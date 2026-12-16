package com.zereboco.app.core.data

import androidx.room.withTransaction
import com.zereboco.app.core.database.ZeRebocoDatabase
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Apaga listas do cache que ninguém abre há [maxAgeDays] dias (buscas antigas, lojas de outro
 * endereço). Roda uma vez por abertura do app, em segundo plano. Mantém o banco pequeno em
 * aparelhos com pouco espaço.
 */
@Singleton
class CacheJanitor @Inject constructor(private val db: ZeRebocoDatabase) {
    suspend fun prune(maxAgeDays: Int = 7, now: Long = System.currentTimeMillis()) {
        val before = now - maxAgeDays * 24L * 60 * 60 * 1000
        // Buscas valem por pouco tempo: as de mais de 1 dia também saem.
        val searchBefore = now - 24L * 60 * 60 * 1000
        val keys = db.listStateDao().keysOlderThan(before) +
            db.listStateDao().keysOlderThan(searchBefore).filter { "|q=" in it }
        if (keys.isEmpty()) return
        // O SQLite aceita até 999 parâmetros por consulta.
        keys.distinct().chunked(500).forEach { chunk ->
            db.withTransaction {
                db.storeDao().clearLists(chunk)
                db.productDao().clearLists(chunk)
                db.listStateDao().delete(chunk)
            }
        }
    }
}
