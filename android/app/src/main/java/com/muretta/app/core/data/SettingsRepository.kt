package com.muretta.app.core.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.muretta.app.core.network.Server
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import java.io.IOException
import javax.inject.Inject
import javax.inject.Singleton

/** Tema escolhido em Conta > Aparência. */
enum class Appearance(val title: String) {
    System("Automático"),
    Light("Claro"),
    Dark("Escuro"),
}

private val Context.settingsStore: DataStore<Preferences> by preferencesDataStore(name = "preferencias")

/** Preferências do aparelho (DataStore: leitura assíncrona, nunca trava a tela). */
@Singleton
class SettingsRepository @Inject constructor(@ApplicationContext context: Context) {
    private val store = context.settingsStore

    private val data: Flow<Preferences> = store.data.catch { e ->
        // Arquivo corrompido: segue com o padrão em vez de fechar o app.
        if (e is IOException) emit(emptyPreferences()) else throw e
    }

    val appearance: Flow<Appearance> = data
        .map { prefs -> Appearance.entries.firstOrNull { it.name == prefs[APPEARANCE] } ?: Appearance.System }
        .distinctUntilChanged()

    val server: Flow<Server> = data.map { Server.fromId(it[SERVER]) }.distinctUntilChanged()

    suspend fun currentServer(): Server = server.first()

    /** A abertura do primeiro uso já foi vista (entrou, criou conta ou tocou em "Agora não"). */
    val onboardingSeen: Flow<Boolean> = data.map { it[ONBOARDING] == true }.distinctUntilChanged()

    suspend fun setOnboardingSeen() {
        store.edit { it[ONBOARDING] = true }
    }

    /** Últimas buscas (mais recente primeiro), guardadas só no aparelho. */
    val recentSearches: Flow<List<String>> = data
        .map { prefs -> prefs[RECENT]?.split('\n')?.filter { it.isNotBlank() }.orEmpty() }
        .distinctUntilChanged()

    suspend fun addRecentSearch(term: String) {
        val clean = term.trim().take(60)
        if (clean.length < 2) return
        store.edit { prefs ->
            val current = prefs[RECENT]?.split('\n')?.filter { it.isNotBlank() }.orEmpty()
            prefs[RECENT] = (listOf(clean) + current.filterNot { it.equals(clean, ignoreCase = true) })
                .take(MAX_RECENT).joinToString("\n")
        }
    }

    suspend fun clearRecentSearches() {
        store.edit { it.remove(RECENT) }
    }

    /** Endereço escolhido para entregar (id local). null = o primeiro da lista, ou nenhum. */
    val selectedAddressId: Flow<String?> = data.map { it[ADDRESS] }.distinctUntilChanged()

    suspend fun setSelectedAddressId(id: String?) {
        store.edit { if (id == null) it.remove(ADDRESS) else it[ADDRESS] = id }
    }

    suspend fun setAppearance(value: Appearance) {
        store.edit { it[APPEARANCE] = value.name }
    }

    suspend fun setServer(value: Server) {
        store.edit { it[SERVER] = value.name }
    }

    private companion object {
        val APPEARANCE = stringPreferencesKey("aparencia")
        val SERVER = stringPreferencesKey("servidor")
        val RECENT = stringPreferencesKey("buscas_recentes")
        val ADDRESS = stringPreferencesKey("endereco_atual")
        val ONBOARDING = booleanPreferencesKey("abertura_vista")
        const val MAX_RECENT = 8
    }
}
