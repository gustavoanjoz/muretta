package com.muretta.app.core.database

import androidx.room.Database
import androidx.room.RoomDatabase

/**
 * Banco local (cache offline). Mudou uma entidade? Suba a versão e escreva a migração
 * (os esquemas ficam em app/schemas). Como é só cache, uma migração destrutiva também é
 * aceitável: dados da pessoa ficam em UserDatabase.
 *
 * v2: coluna search_text (busca sem internet).
 * v3: logo_url das lojas e índices por id e por loja + categoria.
 */
@Database(
    entities = [
        CategoryEntity::class,
        StoreListItemEntity::class,
        ProductListItemEntity::class,
        ListStateEntity::class,
    ],
    version = 3,
    exportSchema = true,
)
abstract class MurettaDatabase : RoomDatabase() {
    abstract fun categoryDao(): CategoryDao
    abstract fun storeDao(): StoreDao
    abstract fun productDao(): ProductDao
    abstract fun listStateDao(): ListStateDao
}
