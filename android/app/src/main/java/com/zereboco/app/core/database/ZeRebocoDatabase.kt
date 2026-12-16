package com.zereboco.app.core.database

import androidx.room.Database
import androidx.room.RoomDatabase

/**
 * Banco local (cache offline). Mudou uma entidade? Suba a versão e escreva a migração
 * (os esquemas ficam em app/schemas). Como é só cache, uma migração destrutiva também é
 * aceitável, mas nunca para dados do usuário (carrinho, endereços) quando eles vierem para cá.
 */
@Database(
    entities = [
        CategoryEntity::class,
        StoreListItemEntity::class,
        ProductListItemEntity::class,
        ListStateEntity::class,
    ],
    version = 1,
    exportSchema = true,
)
abstract class ZeRebocoDatabase : RoomDatabase() {
    abstract fun categoryDao(): CategoryDao
    abstract fun storeDao(): StoreDao
    abstract fun productDao(): ProductDao
    abstract fun listStateDao(): ListStateDao
}
