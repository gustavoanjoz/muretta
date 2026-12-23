package com.muretta.app.core.database

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store

/**
 * Cache offline do catálogo. Cada lista paginada (lojas perto de um ponto, produtos de uma
 * loja, de uma categoria ou de uma busca) tem uma chave (`listKey`) e guarda as linhas na ordem
 * do servidor (`position`). Assim:
 * - a tela abre na hora com o que já foi baixado, mesmo sem internet;
 * - atualizar uma lista troca só as linhas dela, numa transação (nunca fica pela metade);
 * - listas antigas são apagadas por [CacheJanitor] para o app não crescer no aparelho.
 */
@Entity(tableName = "categories")
data class CategoryEntity(
    @PrimaryKey val id: String,
    val name: String,
    val position: Int,
)

@Entity(
    tableName = "store_list_items",
    primaryKeys = ["list_key", "id"],
    // "id": a tela da loja, o carrinho e os pedidos procuram a loja em qualquer lista.
    indices = [Index(value = ["list_key", "position"]), Index(value = ["id"])],
)
data class StoreListItemEntity(
    @ColumnInfo(name = "list_key") val listKey: String,
    val position: Int,
    val id: String,
    val name: String,
    val district: String?,
    val city: String?,
    @ColumnInfo(name = "distance_km") val distanceKm: Double?,
    @ColumnInfo(name = "delivers_here") val deliversHere: Boolean,
    @ColumnInfo(name = "is_open") val isOpen: Boolean,
    @ColumnInfo(name = "eta_minutes") val etaMinutes: Int,
    @ColumnInfo(name = "delivery_fee_cents") val deliveryFeeCents: Int,
    @ColumnInfo(name = "min_order_cents") val minOrderCents: Int,
    @ColumnInfo(name = "free_delivery_over_cents") val freeDeliveryOverCents: Int?,
    @ColumnInfo(name = "brand_color") val brandColor: String?,
    @ColumnInfo(name = "logo_url") val logoUrl: String?,
)

@Entity(
    tableName = "product_list_items",
    primaryKeys = ["list_key", "id"],
    // "id": tela do produto. "store_id, category_id": "Combina com" e filtros da loja.
    indices = [Index(value = ["list_key", "position"]), Index(value = ["id"]), Index(value = ["store_id", "category_id"])],
)
data class ProductListItemEntity(
    @ColumnInfo(name = "list_key") val listKey: String,
    val position: Int,
    val id: String,
    @ColumnInfo(name = "store_id") val storeId: String,
    @ColumnInfo(name = "category_id") val categoryId: String,
    val name: String,
    val description: String,
    val brand: String?,
    val unit: String,
    @ColumnInfo(name = "price_cents") val priceCents: Int,
    @ColumnInfo(name = "stock_qty") val stockQty: Int?,
    @ColumnInfo(name = "image_url") val imageUrl: String?,
    /** Nome, marca e descrição sem acento e em minúsculas: busca sem internet no que já foi baixado. */
    @ColumnInfo(name = "search_text") val searchText: String,
)

/** Onde cada lista parou (próxima página) e quando foi atualizada (para saber se está velha). */
@Entity(tableName = "list_state")
data class ListStateEntity(
    @PrimaryKey @ColumnInfo(name = "list_key") val listKey: String,
    @ColumnInfo(name = "next_offset") val nextOffset: Int?,
    @ColumnInfo(name = "updated_at") val updatedAt: Long,
)

fun CategoryEntity.toModel() = Category(id = id, name = name)

fun StoreListItemEntity.toModel() = Store(
    id = id, name = name, district = district, city = city, distanceKm = distanceKm,
    deliversHere = deliversHere, isOpen = isOpen, etaMinutes = etaMinutes,
    deliveryFeeCents = deliveryFeeCents, minOrderCents = minOrderCents,
    freeDeliveryOverCents = freeDeliveryOverCents, brandColor = brandColor, logoUrl = logoUrl,
)

fun ProductListItemEntity.toModel() = Product(
    id = id, storeId = storeId, categoryId = categoryId, name = name, description = description,
    brand = brand, unit = unit, priceCents = priceCents, stockQty = stockQty, imageUrl = imageUrl,
)
