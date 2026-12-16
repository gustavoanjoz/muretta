package com.zereboco.app.core.network

import okhttp3.Interceptor
import okhttp3.Response
import java.io.IOException
import kotlin.random.Random

/**
 * Tenta de novo pedidos de leitura (GET/HEAD) que falham por rede instável ou servidor
 * momentaneamente fora (502/503/504), com espera crescente e aleatória (evita todos os
 * celulares baterem no servidor ao mesmo tempo quando ele volta).
 *
 * Nunca repete POST/PUT/PATCH/DELETE: um pedido criado duas vezes é pior que um erro na tela.
 */
class RetryInterceptor(
    private val maxRetries: Int = 2,
    private val baseDelayMs: Long = 600,
    private val sleeper: (Long) -> Unit = Thread::sleep,
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val request = chain.request()
        if (request.method != "GET" && request.method != "HEAD") return chain.proceed(request)

        var attempt = 0
        while (true) {
            val canRetry = attempt < maxRetries && !chain.call().isCanceled()
            try {
                val response = chain.proceed(request)
                if (response.code !in RETRYABLE_CODES || !canRetry) return response
                response.close()
            } catch (e: IOException) {
                if (!canRetry) throw e
            }
            attempt++
            sleeper(backoff(attempt))
        }
    }

    private fun backoff(attempt: Int): Long {
        val exp = baseDelayMs * (1L shl (attempt - 1))
        return exp + Random.nextLong(exp / 2 + 1)
    }

    private companion object {
        val RETRYABLE_CODES = setOf(502, 503, 504)
    }
}
