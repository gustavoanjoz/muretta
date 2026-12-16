package com.zereboco.app.core.userdb

import androidx.room.ColumnInfo
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow

/**
 * Dados da pessoa (carrinho; depois endereços e pedidos pendentes), separados do cache do
 * catálogo. O cache pode ser apagado à vontade (Conta > Limpar, troca de servidor, migração
 * destrutiva); este banco NÃO: toda mudança de versão precisa de migração (esquemas em app/schemas).
 */
@Database(
    entities = [CartItemEntity::class, CartStoreEntity::class],
    version = 1,
    exportSchema = true,
)
abstract class UserDatabase : RoomDatabase() {
    abstract fun cartDao(): CartDao
}

/** Item do carrinho com a foto do produto no momento em que foi adicionado (abre sem internet). */
@Entity(tableName = "cart_items")
data class CartItemEntity(
    @PrimaryKey @ColumnInfo(name = "product_id") val productId: String,
    @ColumnInfo(name = "store_id") val storeId: String,
    @ColumnInfo(name = "category_id") val categoryId: String,
    val name: String,
    val unit: String,
    @ColumnInfo(name = "price_cents") val priceCents: Int,
    @ColumnInfo(name = "image_url") val imageUrl: String?,
    val quantity: Int,
    @ColumnInfo(name = "added_at") val addedAt: Long,
)

/** Loja do carrinho (marketplace: um carrinho é sempre de uma loja só). Linha única (id = 0). */
@Entity(tableName = "cart_store")
data class CartStoreEntity(
    @PrimaryKey val id: Int = 0,
    @ColumnInfo(name = "store_id") val storeId: String,
    val name: String,
    @ColumnInfo(name = "brand_color") val brandColor: String?,
    @ColumnInfo(name = "eta_minutes") val etaMinutes: Int,
    @ColumnInfo(name = "delivery_fee_cents") val deliveryFeeCents: Int,
    @ColumnInfo(name = "min_order_cents") val minOrderCents: Int,
    @ColumnInfo(name = "free_delivery_over_cents") val freeDeliveryOverCents: Int?,
    @ColumnInfo(name = "is_open") val isOpen: Boolean,
)

@Dao
interface CartDao {
    @Query("SELECT * FROM cart_items ORDER BY added_at")
    fun observeItems(): Flow<List<CartItemEntity>>

    @Query("SELECT * FROM cart_store WHERE id = 0")
    fun observeStore(): Flow<CartStoreEntity?>

    @Query("SELECT * FROM cart_store WHERE id = 0")
    suspend fun store(): CartStoreEntity?

    @Query("SELECT * FROM cart_items WHERE product_id = :productId")
    suspend fun item(productId: String): CartItemEntity?

    @Query("SELECT COUNT(*) FROM cart_items")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertItem(item: CartItemEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertStore(store: CartStoreEntity)

    @Query("UPDATE cart_items SET quantity = :quantity WHERE product_id = :productId")
    suspend fun setQuantity(productId: String, quantity: Int)

    @Query("DELETE FROM cart_items WHERE product_id = :productId")
    suspend fun deleteItem(productId: String)

    @Query("DELETE FROM cart_items")
    suspend fun clearItems()

    @Query("DELETE FROM cart_store")
    suspend fun clearStore()

    /** Tirou o último item: o carrinho deixa de ter loja. */
    @Transaction
    suspend fun deleteItemAndMaybeStore(productId: String) {
        deleteItem(productId)
        if (count() == 0) clearStore()
    }

    @Transaction
    suspend fun clear() {
        clearItems()
        clearStore()
    }
}
