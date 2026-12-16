package com.zereboco.app.core

import com.zereboco.app.core.model.OrderStatus
import com.zereboco.app.core.network.MerchantOrdersResponse
import com.zereboco.app.ui.merchant.nextForStore
import com.zereboco.app.ui.merchant.stopForStore
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MerchantTest {
    private val json = Json { ignoreUnknownKeys = true; explicitNulls = false; coerceInputValues = true }

    @Test
    fun lojaAvancaUmPassoPorVez() {
        assertEquals(OrderStatus.Accepted, OrderStatus.Placed.nextForStore()?.first)
        assertEquals(OrderStatus.Preparing, OrderStatus.Accepted.nextForStore()?.first)
        assertEquals(OrderStatus.OutForDelivery, OrderStatus.Preparing.nextForStore()?.first)
        assertEquals(OrderStatus.Delivered, OrderStatus.OutForDelivery.nextForStore()?.first)
        assertNull(OrderStatus.Delivered.nextForStore())
        assertNull(OrderStatus.Canceled.nextForStore())
        assertNull(OrderStatus.Rejected.nextForStore())
    }

    @Test
    fun lojaRecusaAntesDeAceitarECancelaEnquantoSepara() {
        // Mesmas regras de TRANSITIONS no servidor: saiu para entrega, não cancela mais.
        assertEquals(OrderStatus.Rejected, OrderStatus.Placed.stopForStore()?.first)
        assertEquals(OrderStatus.Canceled, OrderStatus.Accepted.stopForStore()?.first)
        assertEquals(OrderStatus.Canceled, OrderStatus.Preparing.stopForStore()?.first)
        assertNull(OrderStatus.OutForDelivery.stopForStore())
        assertNull(OrderStatus.Delivered.stopForStore())
    }

    @Test
    fun lePedidosDaLojaComCamposFaltando() {
        val body = """{"orders":[{"id":"o_1","status":"preparing","total_cents":4590,"payment_method":"cash","open_issues":2,"extra":1},{"id":"o_2"}]}"""
        val orders = json.decodeFromString<MerchantOrdersResponse>(body).orders
        assertEquals(2, orders.size)
        assertEquals(4590, orders[0].totalCents)
        assertEquals(2, orders[0].openIssues)
        assertEquals("placed", orders[1].status)
    }
}
