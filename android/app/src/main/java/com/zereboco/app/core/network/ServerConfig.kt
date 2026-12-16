package com.zereboco.app.core.network

import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.Interceptor
import okhttp3.Response

/** Servidores prontos (Conta > Servidor). O primeiro é o padrão. Iguais aos do app RN. */
enum class Server(val title: String, val shortTitle: String, val url: String) {
    Nuvem("Nuvem (Cloudflare)", "Nuvem", "https://ze-reboco-api.ze-reboco-api.workers.dev/"),
    Emulador("Este PC (emulador Android)", "Este PC", "http://10.0.2.2:8787/"),
    ;

    companion object {
        val Default = Nuvem
        fun fromId(id: String?): Server = entries.firstOrNull { it.name == id } ?: Default
    }
}

/**
 * Endereço do servidor em uso. O Retrofit é criado uma vez com um endereço provisório e este
 * interceptor troca o host em cada pedido, para mudar de servidor sem recriar o cliente.
 */
class ServerConfig {
    @Volatile
    var baseUrl: HttpUrl = Server.Default.url.toHttpUrl()
        private set

    fun use(server: Server) {
        baseUrl = server.url.toHttpUrl()
    }

    /** URL completa de uma foto guardada no R2 (`/img/<key>`). */
    fun imageUrl(key: String): String = baseUrl.newBuilder().addPathSegment("img").addEncodedPathSegments(key).build().toString()

    val interceptor = Interceptor { chain ->
        val request = chain.request()
        if (request.url.host != PLACEHOLDER_HOST) return@Interceptor chain.proceed(request)
        val base = baseUrl
        val url = request.url.newBuilder()
            .scheme(base.scheme)
            .host(base.host)
            .port(base.port)
            .build()
        chain.proceed(request.newBuilder().url(url).build())
    }

    companion object {
        const val PLACEHOLDER_HOST = "api.zereboco.invalid"
        const val PLACEHOLDER_URL = "https://$PLACEHOLDER_HOST/"
    }
}

/** Cabeçalhos comuns: identifica a versão do app nos logs do servidor. */
class HeadersInterceptor(private val userAgent: String) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response =
        chain.proceed(
            chain.request().newBuilder()
                .header("User-Agent", userAgent)
                .header("Accept", "application/json")
                .build(),
        )
}
