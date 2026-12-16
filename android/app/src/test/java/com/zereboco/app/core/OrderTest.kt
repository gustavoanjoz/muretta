package com.zereboco.app.core

import com.zereboco.app.core.data.OrderRepository
import com.zereboco.app.core.data.toModel
import com.zereboco.app.core.model.OrderStatus
import com.zereboco.app.core.model.PaymentMethod
import com.zereboco.app.core.network.CreateOrderRequest
import com.zereboco.app.core.network.OrderDetailResponse
import com.zereboco.app.core.network.OrderItemInput
import com.zereboco.app.core.network.OrderSummaryDto
import com.zereboco.app.core.network.QuoteResponse
import com.zereboco.app.core.util.Time
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.TimeZone

class OrderTest {
    private val json = Json { ignoreUnknownKeys = true; explicitNulls = false; coerceInputValues = true }
    private val sp = TimeZone.getTimeZone("America/Sao_Paulo")

    @Test fun parsesIsoDates() {
        val t = Time.parseIso("2026-12-16T17:30:00.000Z")!!
        assertEquals("14:30", Time.clock(t, sp))
        assertEquals(t, Time.parseIso("2026-12-16T17:30:00Z"))
        assertNull(Time.parseIso("ontem"))
        assertNull(Time.parseIso(null))
    }

    @Test fun daysAreFriendly() {
        val now = Time.parseIso("2026-12-16T20:00:00.000Z")!!
        assertEquals("hoje, 14:30", Time.dayAndClock(Time.parseIso("2026-12-16T17:30:00.000Z")!!, now, sp))
        assertEquals("ontem, 09:05", Time.dayAndClock(Time.parseIso("2026-12-15T12:05:00.000Z")!!, now, sp))
        assertEquals("01/12, 10:00", Time.dayAndClock(Time.parseIso("2026-12-01T13:00:00.000Z")!!, now, sp))
    }

    @Test fun statusFlow() {
        assertEquals(OrderStatus.OutForDelivery, OrderStatus.fromId("out_for_delivery"))
        assertTrue(OrderStatus.Preparing.isActive)
        assertFalse(OrderStatus.Delivered.isActive)
        assertFalse(OrderStatus.Canceled.isActive)
        assertEquals(5, OrderStatus.Flow.size)
    }

    @Test fun parsesQuoteAndOrder() {
        val q = json.decodeFromString<QuoteResponse>(
            """{"quote":{"subtotal_cents":5980,"delivery_fee_cents":790,"total_cents":6770,"vehicle":"moto","total_weight_g":0,"eta_minutes":25,"promised_at":"2026-12-16T17:30:00.000Z","distance_km":0.4,"min_order_cents":2000,"free_delivery_over_cents":15000,"missing_for_free_delivery_cents":9020,"out_of_stock":[],"problems":["store_closed"]}}""",
        ).quote.toModel()
        assertEquals(6770, q.totalCents)
        assertFalse(q.byCar)
        assertFalse(q.canOrder)

        val o = json.decodeFromString<OrderDetailResponse>(
            """{"order":{"id":"o_1","customer_id":"u","store_id":"s_1","store_name":"Casa do Construtor","status":"preparing","delivery_address":{"street":"Rua A","number":"10","district":"Centro","city":"São Paulo"},"subtotal_cents":1000,"delivery_fee_cents":0,"total_cents":1000,"payment_method":"cash","change_for_cents":5000,"promised_at":"2026-12-16T17:30:00.000Z","vehicle":"carro","substitution_policy":"similar","created_at":"2026-12-16T17:00:00.000Z","on_time":null,"items":[{"product_id":"p","name":"Veda rosca","unit":"un","unit_price_cents":500,"qty":2}],"events":[{"status":"placed","created_at":"2026-12-16T17:00:00.000Z"}],"review":null,"issues":[]}}""",
        ).order.toModel()
        assertEquals(OrderStatus.Preparing, o.status)
        assertEquals(PaymentMethod.Cash, o.payment)
        assertTrue(o.byCar)
        assertEquals("Rua A, 10", o.addressLine)
        assertFalse(o.canCancel)
        assertNull(o.rating)
    }

    @Test fun orderBodyLeavesOutEmptyOptionals() {
        val body = json.encodeToString(
            CreateOrderRequest.serializer(),
            CreateOrderRequest("s", "a", "pix_on_delivery", "call", listOf(OrderItemInput("p", 2))),
        )
        assertEquals("""{"store_id":"s","address_id":"a","payment_method":"pix_on_delivery","substitution_policy":"call","items":[{"product_id":"p","qty":2}]}""", body)
    }

    @Test fun findsOrderCreatedDuringDroppedConnection() {
        val started = Time.parseIso("2026-12-16T17:00:00.000Z")!!
        val list = listOf(
            OrderSummaryDto("old", "s_1", totalCents = 6770, createdAt = "2026-12-16T15:00:00.000Z"),
            OrderSummaryDto("other", "s_2", totalCents = 6770, createdAt = "2026-12-16T17:00:05.000Z"),
            OrderSummaryDto("new", "s_1", totalCents = 6770, createdAt = "2026-12-16T17:00:04.000Z"),
        )
        assertEquals("new", OrderRepository.matchJustPlaced(list, "s_1", 6770, started)?.id)
        assertNull(OrderRepository.matchJustPlaced(list, "s_1", 9999, started))
    }
}
