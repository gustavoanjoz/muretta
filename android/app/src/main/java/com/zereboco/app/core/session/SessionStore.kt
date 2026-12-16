package com.zereboco.app.core.session

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.zereboco.app.core.di.AppScope
import com.zereboco.app.core.model.User
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import java.io.IOException
import javax.inject.Inject
import javax.inject.Singleton

/** Sessão aberta: o token (Bearer) e a última cópia do perfil, para a Conta abrir sem internet. */
data class Session(val token: String, val user: User?)

// Arquivo fora do backup do Android (res/xml/backup_rules.xml): o token não vai para a nuvem.
private val Context.sessionStore: DataStore<Preferences> by preferencesDataStore(name = "sessao")

/**
 * Guarda a sessão no aparelho. A leitura é assíncrona (DataStore); o interceptor de rede lê o
 * token por [currentToken], que só espera o disco na primeira vez.
 */
@Singleton
class SessionStore @Inject constructor(
    @ApplicationContext context: Context,
    private val json: Json,
    @AppScope private val scope: CoroutineScope,
) {
    private val store = context.sessionStore

    private val stored = store.data
        .catch { e -> if (e is IOException) emit(emptyPreferences()) else throw e }
        .map { prefs ->
            prefs[TOKEN]?.let { token ->
                Session(token, prefs[USER]?.let { runCatching { json.decodeFromString<User>(it) }.getOrNull() })
            }
        }

    /** null = não entrou. Começa como null até o disco responder (a Conta mostra "Entrar" por um instante no máximo). */
    val session: StateFlow<Session?> = stored.stateIn(scope, SharingStarted.Eagerly, null)

    // Cópia em memória do token: o pedido logo depois de entrar já sai com ele (sem esperar o Flow).
    @Volatile private var memoryToken: String? = null
    @Volatile private var memoryKnown = false

    /** Token para o cabeçalho Authorization. Chamado em threads de rede, nunca na principal. */
    fun currentToken(): String? {
        if (memoryKnown) return memoryToken
        val token = runBlocking { stored.first() }?.token
        synchronized(this) {
            if (!memoryKnown) {
                memoryToken = token
                memoryKnown = true
            }
        }
        return memoryToken
    }

    /** Mesmo token, para corrotinas (não bloqueia a thread). */
    suspend fun token(): String? = if (memoryKnown) memoryToken else stored.first()?.token

    private fun remember(token: String?) {
        synchronized(this) {
            memoryToken = token
            memoryKnown = true
        }
    }

    suspend fun save(token: String, user: User?) {
        remember(token)
        store.edit { prefs ->
            prefs[TOKEN] = token
            if (user != null) prefs[USER] = json.encodeToString(User.serializer(), user) else prefs.remove(USER)
        }
    }

    suspend fun updateUser(user: User) {
        store.edit { prefs -> if (prefs[TOKEN] != null) prefs[USER] = json.encodeToString(User.serializer(), user) }
    }

    suspend fun clear() {
        remember(null)
        store.edit { it.clear() }
    }

    /** Sessão vencida (401) vista pela rede: apaga sem esperar quem chamou. */
    fun expire(token: String) {
        synchronized(this) { if (memoryToken == token) remember(null) }
        scope.launch { store.edit { prefs -> if (prefs[TOKEN] == token) prefs.clear() } }
    }

    private companion object {
        val TOKEN = stringPreferencesKey("token")
        val USER = stringPreferencesKey("usuario")
    }
}
