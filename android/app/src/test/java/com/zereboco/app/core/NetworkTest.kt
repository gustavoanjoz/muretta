package com.zereboco.app.core

import com.zereboco.app.core.network.AppError
import com.zereboco.app.core.network.ProductsResponse
import com.zereboco.app.core.network.RetryInterceptor
import com.zereboco.app.core.network.StoresResponse
import kotlinx.serialization.json.Json
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import retrofit2.HttpException
import retrofit2.Response
import java.net.SocketTimeoutException
import java.net.UnknownHostException

class NetworkTest {
    private val json = Json { ignoreUnknownKeys = true; explicitNulls = false; coerceInputValues = true }
    private lateinit var server: MockWebServer

    @Before fun start() {
        server = MockWebServer()
        server.start()
    }

    @After fun stop() {
        server.close()
    }

    private fun client() = OkHttpClient.Builder().addInterceptor(RetryInterceptor(sleeper = {})).build()

    @Test fun retriesGetOnServiceUnavailable() {
        server.enqueue(MockResponse.Builder().code(503).build())
        server.enqueue(MockResponse.Builder().code(502).build())
        server.enqueue(MockResponse.Builder().code(200).body("ok").build())
        val response = client().newCall(Request.Builder().url(server.url("/v1/stores")).build()).execute()
        assertEquals(200, response.code)
        assertEquals(3, server.requestCount)
        response.close()
    }

    @Test fun givesUpAfterMaxRetries() {
        repeat(3) { server.enqueue(MockResponse.Builder().code(503).build()) }
        val response = client().newCall(Request.Builder().url(server.url("/v1/stores")).build()).execute()
        assertEquals(503, response.code)
        assertEquals(3, server.requestCount)
        response.close()
    }

    @Test fun neverRetriesPost() {
        server.enqueue(MockResponse.Builder().code(503).build())
        val request = Request.Builder().url(server.url("/v1/orders")).post("{}".toRequestBody()).build()
        val response = client().newCall(request).execute()
        assertEquals(503, response.code)
        assertEquals(1, server.requestCount)
        response.close()
    }

    @Test fun parsesStoresIgnoringUnknownFields() {
        val body = """
            {"stores":[{"id":"s1","name":"Loja","min_order_cents":1000,"delivery_fee_cents":0,
            "eta_minutes":35,"is_open":true,"distance_km":1.2,"district":"Pinheiros","novo_campo":1,
            "brand_color":null}],"next_offset":20}
        """.trimIndent()
        val r = json.decodeFromString<StoresResponse>(body)
        assertEquals(20, r.nextOffset)
        assertEquals("Pinheiros", r.stores[0].district)
        assertNull(r.stores[0].deliversHere)
        assertNull(r.stores[0].brandColor)
    }

    @Test fun parsesProductsWithMissingOptionals() {
        val r = json.decodeFromString<ProductsResponse>("""{"products":[{"id":"p1","name":"Fita","price_cents":990}]}""")
        assertEquals("un", r.products[0].unit)
        assertNull(r.nextOffset)
    }

    @Test fun mapsErrors() {
        assertEquals(AppError.Offline, AppError.from(UnknownHostException()))
        assertEquals(AppError.Slow, AppError.from(SocketTimeoutException()))
        val http = HttpException(Response.error<Any>(400, """{"error":"invalid_phone"}""".toResponseBody()))
        val mapped = AppError.from(http)
        assertEquals(AppError.Server("invalid_phone", 400), mapped)
        assertEquals("Celular inválido. Use DDD + número.", mapped.message)
        assertTrue(AppError.Offline.isConnectivity)
        assertFalse(mapped.isConnectivity)
        assertEquals("Erro do servidor (http_418).", AppError.from(HttpException(Response.error<Any>(418, "".toResponseBody()))).message)
    }
}
