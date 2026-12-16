package com.zereboco.app.core.network

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

// Formatos da API /v1 (backend/README.md). Campos novos do servidor são ignorados
// (Json { ignoreUnknownKeys = true }), e todo campo opcional tem valor padrão, para o app
// não quebrar quando o backend evoluir.

@Serializable
data class CategoryDto(val id: String, val name: String, val icon: String? = null)

@Serializable
data class CategoriesResponse(val categories: List<CategoryDto> = emptyList())

@Serializable
data class StoreDto(
    val id: String,
    val name: String,
    @SerialName("min_order_cents") val minOrderCents: Int = 0,
    @SerialName("delivery_fee_cents") val deliveryFeeCents: Int = 0,
    @SerialName("eta_minutes") val etaMinutes: Int = 0,
    @SerialName("is_open") val isOpen: Boolean = true,
    @SerialName("distance_km") val distanceKm: Double? = null,
    val district: String? = null,
    val city: String? = null,
    @SerialName("delivers_here") val deliversHere: Boolean? = null,
    @SerialName("free_delivery_over_cents") val freeDeliveryOverCents: Int? = null,
    @SerialName("brand_color") val brandColor: String? = null,
)

@Serializable
data class StoresResponse(
    val stores: List<StoreDto> = emptyList(),
    @SerialName("next_offset") val nextOffset: Int? = null,
)

@Serializable
data class StoreResponse(val store: StoreDto)

@Serializable
data class ProductDto(
    val id: String,
    @SerialName("category_id") val categoryId: String = "",
    val name: String,
    val description: String? = null,
    val brand: String? = null,
    val unit: String = "un",
    @SerialName("price_cents") val priceCents: Int,
    @SerialName("stock_qty") val stockQty: Int? = null,
    @SerialName("image_key") val imageKey: String? = null,
    @SerialName("image_url") val imageUrl: String? = null,
)

@Serializable
data class ProductsResponse(
    val products: List<ProductDto> = emptyList(),
    @SerialName("next_offset") val nextOffset: Int? = null,
)

@Serializable
data class ErrorBody(val error: String? = null)
