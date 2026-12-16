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
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import kotlinx.coroutines.flow.Flow

/**
 * Dados da pessoa (carrinho e endereços; depois pedidos pendentes), separados do cache do
 * catálogo. O cache pode ser apagado à vontade (Conta > Limpar, troca de servidor, migração
 * destrutiva); este banco NÃO: toda mudança de versão precisa de migração (esquemas em app/schemas).
 */
@Database(
    entities = [CartItemEntity::class, CartStoreEntity::class, AddressEntity::class],
    version = 2,
    exportSchema = true,
)
abstract class UserDatabase : RoomDatabase() {
    abstract fun cartDao(): CartDao
    abstract fun addressDao(): AddressDao

    companion object {
        /** Versão 2: endereços. Só cria a tabela nova; o carrinho fica como estava. */
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `addresses` (
                        `id` TEXT NOT NULL,
                        `remote_id` TEXT,
                        `street` TEXT NOT NULL,
                        `number` TEXT NOT NULL,
                        `complement` TEXT,
                        `district` TEXT NOT NULL,
                        `city` TEXT NOT NULL,
                        `state` TEXT NOT NULL,
                        `cep` TEXT NOT NULL,
                        `lat` REAL NOT NULL,
                        `lng` REAL NOT NULL,
                        `reference` TEXT,
                        `place_type` TEXT NOT NULL,
                        `recipient_name` TEXT,
                        `recipient_phone` TEXT,
                        `created_at` INTEGER NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent(),
                )
            }
        }

        val ALL_MIGRATIONS = arrayOf(MIGRATION_1_2)
    }
}

/** Endereço de entrega. `remote_id` = id no servidor (null enquanto não foi enviado). */
@Entity(tableName = "addresses")
data class AddressEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "remote_id") val remoteId: String?,
    val street: String,
    val number: String,
    val complement: String?,
    val district: String,
    val city: String,
    val state: String,
    val cep: String,
    val lat: Double,
    val lng: Double,
    val reference: String?,
    @ColumnInfo(name = "place_type") val placeType: String,
    @ColumnInfo(name = "recipient_name") val recipientName: String?,
    @ColumnInfo(name = "recipient_phone") val recipientPhone: String?,
    @ColumnInfo(name = "created_at") val createdAt: Long,
)

@Dao
interface AddressDao {
    @Query("SELECT * FROM addresses ORDER BY created_at")
    fun observeAll(): Flow<List<AddressEntity>>

    @Query("SELECT * FROM addresses ORDER BY created_at")
    suspend fun all(): List<AddressEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(address: AddressEntity)

    @Query("UPDATE addresses SET remote_id = :remoteId WHERE id = :id")
    suspend fun setRemoteId(id: String, remoteId: String)

    @Query("UPDATE addresses SET remote_id = NULL")
    suspend fun clearRemoteIds()

    @Query("DELETE FROM addresses WHERE id = :id")
    suspend fun delete(id: String)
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
