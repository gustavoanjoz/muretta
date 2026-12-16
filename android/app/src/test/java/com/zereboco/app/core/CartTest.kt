package com.zereboco.app.core

import com.zereboco.app.core.model.Cart
import com.zereboco.app.core.model.CartItem
import com.zereboco.app.core.model.CartStore
import com.zereboco.app.core.model.Product
import com.zereboco.app.ui.home.HomeShelves
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CartTest {
    private val store = CartStore("s1", "Loja", null, 30, deliveryFeeCents = 790, minOrderCents = 2000, freeDeliveryOverCents = 10000, isOpen = true)
    private fun item(id: String, price: Int, qty: Int) = CartItem(id, "s1", "tintas", id, "un", price, null, qty)

    @Test fun totalsAndDelivery() {
        val cart = Cart(store, listOf(item("a", 1500, 2), item("b", 990, 1)))
        assertEquals(3, cart.count)
        assertEquals(3990, cart.subtotalCents)
        assertEquals(790, cart.deliveryFeeCents)
        assertEquals(4780, cart.totalCents)
        assertEquals(6010, cart.missingForFreeDeliveryCents)
        assertNull(cart.missingForMinOrderCents)
        assertEquals(2, cart.quantityOf("a"))
        assertEquals(0, cart.quantityOf("x"))
    }

    @Test fun freeDeliveryAndMinOrder() {
        val free = Cart(store, listOf(item("a", 5000, 2)))
        assertEquals(0, free.deliveryFeeCents)
        assertNull(free.missingForFreeDeliveryCents)
        val small = Cart(store, listOf(item("a", 500, 1)))
        assertEquals(1500, small.missingForMinOrderCents)
        assertEquals(0, Cart.Empty.deliveryFeeCents)
    }

    @Test fun shelves() {
        fun p(id: String, cat: String, price: Int, stock: Int? = null) =
            Product(id, "s1", cat, id, "", null, "un", price, stock, null)
        val shelves = HomeShelves.from(
            listOf(p("1", "a", 3000), p("2", "a", 1000), p("3", "b", 1500), p("4", "c", 500, stock = 0), p("5", "c", 2500)),
        )
        assertEquals(listOf("1", "3", "5"), shelves.featured.map { it.id })
        assertEquals(listOf("2", "3"), shelves.upTo20.map { it.id })
    }
}
