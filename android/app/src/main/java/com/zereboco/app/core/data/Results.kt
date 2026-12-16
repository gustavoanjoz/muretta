package com.zereboco.app.core.data

import kotlin.coroutines.cancellation.CancellationException

/** Igual a runCatching, mas não engole o cancelamento da corrotina (tela fechada = parar). */
inline fun <T> suspendRunCatching(block: () -> T): Result<T> =
    try {
        Result.success(block())
    } catch (e: CancellationException) {
        throw e
    } catch (t: Throwable) {
        Result.failure(t)
    }
