package com.zereboco.app.core.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.zereboco.app.core.network.Server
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

    suspend fun setAppearance(value: Appearance) {
        store.edit { it[APPEARANCE] = value.name }
    }

    suspend fun setServer(value: Server) {
        store.edit { it[SERVER] = value.name }
    }

    private companion object {
        val APPEARANCE = stringPreferencesKey("aparencia")
        val SERVER = stringPreferencesKey("servidor")
    }
}
