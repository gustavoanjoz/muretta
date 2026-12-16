package com.zereboco.app.core.model

import androidx.compose.runtime.Immutable

@Immutable
data class CartItem(
    val productId: String,
    val storeId: String,
    val categoryId: String,
    val name: String,
    val unit: String,
    val priceCents: Int,
    val imageUrl: String?,
    val quantity: Int,
) {
    val totalCents: Int get() = priceCents * quantity
}

/** Resumo da loja guardado com o carrinho (o suficiente para calcular entrega sem internet). */
@Immutable
data class CartStore(
    val id: String,
    val name: String,
    val brandColor: String?,
    val etaMinutes: Int,
    val deliveryFeeCents: Int,
    val minOrderCents: Int,
    val freeDeliveryOverCents: Int?,
    val isOpen: Boolean,
)

/** Carrinho de uma loja. Os valores de entrega são estimativa; a cotação do servidor manda no checkout. */
@Immutable
data class Cart(val store: CartStore?, val items: List<CartItem>) {
    val isEmpty: Boolean get() = items.isEmpty()
    val count: Int get() = items.sumOf { it.quantity }
    val subtotalCents: Int get() = items.sumOf { it.totalCents }

    val deliveryFeeCents: Int
        get() {
            val s = store ?: return 0
            if (isEmpty) return 0
            val free = s.freeDeliveryOverCents
            return if (free != null && subtotalCents >= free) 0 else s.deliveryFeeCents
        }

    /** Quanto falta para o frete grátis (null se a loja não tem frete grátis ou já atingiu). */
    val missingForFreeDeliveryCents: Int?
        get() {
            val free = store?.freeDeliveryOverCents ?: return null
            return (free - subtotalCents).takeIf { it > 0 }
        }

    /** Quanto falta para o pedido mínimo (null se já atingiu). */
    val missingForMinOrderCents: Int?
        get() = ((store?.minOrderCents ?: 0) - subtotalCents).takeIf { it > 0 }

    val totalCents: Int get() = subtotalCents + deliveryFeeCents

    fun quantityOf(productId: String): Int = items.firstOrNull { it.productId == productId }?.quantity ?: 0

    companion object {
        const val MAX_QUANTITY = 99
        val Empty = Cart(null, emptyList())
    }
}
