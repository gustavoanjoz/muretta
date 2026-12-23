package com.muretta.app.core.model

import androidx.compose.runtime.Immutable

/** Categoria do catálogo (mesmos ids do backend e do app iOS). */
@Immutable
data class Category(val id: String, val name: String)

/** Loja do marketplace, como aparece na lista, na tela da loja e no carrinho. */
@Immutable
data class Store(
    val id: String,
    val name: String,
    val district: String?,
    val city: String?,
    val distanceKm: Double?,
    val deliversHere: Boolean,
    val isOpen: Boolean,
    val etaMinutes: Int,
    val deliveryFeeCents: Int,
    val minOrderCents: Int,
    val freeDeliveryOverCents: Int?,
    /** Cor da marca em "#RRGGBB" (capa e avatar). */
    val brandColor: String?,
    /** Foto da loja. null = o app desenha um logo com a cor e as iniciais. */
    val logoUrl: String? = null,
)

/** Produto de uma loja. Preço em centavos, igual à API. */
@Immutable
data class Product(
    val id: String,
    val storeId: String,
    val categoryId: String,
    val name: String,
    val description: String,
    val brand: String?,
    val unit: String,
    val priceCents: Int,
    val stockQty: Int?,
    val imageUrl: String?,
)

/** Ponto de entrega (lat/lng). */
@Immutable
data class GeoPoint(val lat: Double, val lng: Double) {
    /** Chave estável para o cache (~110 m de precisão): mudar pouco o ponto não joga o cache fora. */
    val cacheKey: String get() = "%.3f,%.3f".format(java.util.Locale.ROOT, lat, lng)

    companion object {
        /** SUPOSIÇÃO (igual aos apps iOS e RN): sem endereço, as lojas são buscadas a partir do centro de SP. */
        val Default = GeoPoint(-23.5505, -46.6333)
    }
}
