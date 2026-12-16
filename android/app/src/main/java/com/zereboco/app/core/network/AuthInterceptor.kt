package com.zereboco.app.core.network

import okhttp3.Interceptor
import okhttp3.Response

/**
 * Põe `Authorization: Bearer` só nos pedidos para a API (host provisório de [ServerConfig]).
 * Fotos de lojas e CDNs passam pelo mesmo cliente e nunca recebem o token.
 * Resposta 401 com token = sessão vencida: a sessão é apagada e a Conta volta para "Entrar".
 */
class AuthInterceptor(
    private val token: () -> String?,
    private val onExpired: (String) -> Unit,
) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val request = chain.request()
        if (request.url.host != ServerConfig.PLACEHOLDER_HOST || request.header("Authorization") != null) {
            return chain.proceed(request)
        }
        val token = token() ?: return chain.proceed(request)
        val response = chain.proceed(request.newBuilder().header("Authorization", "Bearer $token").build())
        if (response.code == 401 && !request.url.encodedPath.contains("/auth/")) onExpired(token)
        return response
    }
}
