package com.zereboco.app.core.data

import androidx.paging.LoadType
import androidx.paging.PagingState
import androidx.paging.RemoteMediator
import androidx.room.withTransaction
import com.zereboco.app.core.database.ListStateEntity
import com.zereboco.app.core.database.ZeRebocoDatabase
import com.zereboco.app.core.network.AppErrorException
import com.zereboco.app.core.network.toAppError
import kotlin.coroutines.cancellation.CancellationException

/** Uma página do servidor: itens e o offset da próxima (null = acabou). */
data class OffsetPage<T>(val items: List<T>, val nextOffset: Int?)

/**
 * Busca páginas por offset (contrato da API: `offset` + `next_offset`) e grava no banco.
 * A tela lê sempre do banco (fonte única), então:
 * - sem internet, a lista mostra o que já foi baixado e o erro aparece só como aviso;
 * - a lista só é trocada depois que a primeira página nova chegou (nunca fica vazia por erro);
 * - se a lista foi atualizada há menos de [maxAgeMs], abre sem ir ao servidor (economiza dados).
 */
abstract class OffsetRemoteMediator<Remote : Any, Local : Any>(
    private val db: ZeRebocoDatabase,
    private val listKey: String,
    private val maxAgeMs: Long,
    private val clock: () -> Long = System::currentTimeMillis,
) : RemoteMediator<Int, Local>() {

    protected abstract suspend fun fetch(offset: Int, pageSize: Int): OffsetPage<Remote>
    protected abstract suspend fun clear(listKey: String)
    protected abstract suspend fun maxPosition(listKey: String): Int
    protected abstract suspend fun insert(listKey: String, startPosition: Int, items: List<Remote>)

    override suspend fun initialize(): InitializeAction {
        val state = db.listStateDao().get(listKey) ?: return InitializeAction.LAUNCH_INITIAL_REFRESH
        val fresh = clock() - state.updatedAt < maxAgeMs
        return if (fresh) InitializeAction.SKIP_INITIAL_REFRESH else InitializeAction.LAUNCH_INITIAL_REFRESH
    }

    override suspend fun load(loadType: LoadType, state: PagingState<Int, Local>): MediatorResult {
        val offset = when (loadType) {
            LoadType.REFRESH -> 0
            LoadType.PREPEND -> return MediatorResult.Success(endOfPaginationReached = true)
            LoadType.APPEND -> {
                val saved = db.listStateDao().get(listKey)
                    ?: return MediatorResult.Success(endOfPaginationReached = false)
                saved.nextOffset ?: return MediatorResult.Success(endOfPaginationReached = true)
            }
        }
        return try {
            val page = fetch(offset, state.config.pageSize)
            db.withTransaction {
                val start = if (loadType == LoadType.REFRESH) {
                    clear(listKey)
                    0
                } else {
                    maxPosition(listKey) + 1
                }
                insert(listKey, start, page.items)
                db.listStateDao().upsert(ListStateEntity(listKey, page.nextOffset, clock()))
            }
            MediatorResult.Success(endOfPaginationReached = page.nextOffset == null || page.items.isEmpty())
        } catch (e: CancellationException) {
            throw e
        } catch (t: Throwable) {
            MediatorResult.Error(AppErrorException(t.toAppError()))
        }
    }
}
