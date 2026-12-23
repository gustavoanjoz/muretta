package com.muretta.app.core.database

import androidx.paging.PagingSource
import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
interface CategoryDao {
    @Query("SELECT * FROM categories ORDER BY position")
    fun observeAll(): Flow<List<CategoryEntity>>

    @Query("DELETE FROM categories")
    suspend fun clear()

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<CategoryEntity>)

    @Transaction
    suspend fun replaceAll(items: List<CategoryEntity>) {
        clear()
        insertAll(items)
    }
}

@Dao
interface StoreDao {
    @Query("SELECT * FROM store_list_items WHERE list_key = :listKey ORDER BY position")
    fun pagingSource(listKey: String): PagingSource<Int, StoreListItemEntity>

    /** Última versão conhecida da loja, em qualquer lista (abre a tela da loja na hora). */
    @Query("SELECT * FROM store_list_items WHERE id = :id LIMIT 1")
    fun observe(id: String): Flow<StoreListItemEntity?>

    /** Lojas pelo id (foto e cor nos Pedidos). */
    @Query("SELECT * FROM store_list_items WHERE rowid IN (SELECT MIN(rowid) FROM store_list_items WHERE id IN (:ids) GROUP BY id)")
    fun observeByIds(ids: List<String>): Flow<List<StoreListItemEntity>>

    /** Primeira loja aberta que entrega no ponto (a "loja da Início"). */
    @Query("SELECT id FROM store_list_items WHERE list_key = :listKey AND is_open = 1 AND delivers_here = 1 ORDER BY position LIMIT 1")
    fun observeFirstOpen(listKey: String): Flow<String?>

    @Query("SELECT COALESCE(MAX(position), -1) FROM store_list_items WHERE list_key = :listKey")
    suspend fun maxPosition(listKey: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<StoreListItemEntity>)

    @Query("DELETE FROM store_list_items WHERE list_key = :listKey")
    suspend fun clearList(listKey: String)

    @Query("DELETE FROM store_list_items WHERE list_key IN (:listKeys)")
    suspend fun clearLists(listKeys: List<String>)
}

@Dao
interface ProductDao {
    @Query("SELECT * FROM product_list_items WHERE list_key = :listKey ORDER BY position")
    fun pagingSource(listKey: String): PagingSource<Int, ProductListItemEntity>

    /** Versão mais recente do produto em qualquer lista (abre a tela do produto na hora). */
    @Query(
        "SELECT p.* FROM product_list_items p LEFT JOIN list_state s ON s.list_key = p.list_key " +
            "WHERE p.id = :id ORDER BY s.updated_at DESC LIMIT 1",
    )
    fun observe(id: String): Flow<ProductListItemEntity?>

    /**
     * Busca sem internet nos produtos já baixados da loja (qualquer lista). [pattern] vem de
     * [com.muretta.app.core.data.CatalogRepository.localPattern]: termos sem acento entre %.
     */
    @Query(
        "SELECT * FROM product_list_items WHERE rowid IN (" +
            "SELECT MIN(rowid) FROM product_list_items WHERE store_id = :storeId AND search_text LIKE :pattern GROUP BY id" +
            ") ORDER BY name LIMIT :limit",
    )
    suspend fun searchCached(storeId: String, pattern: String, limit: Int): List<ProductListItemEntity>

    /** "Combina com": outros produtos da mesma loja e categoria, entre os já baixados (sem ir ao servidor). */
    @Query(
        "SELECT * FROM product_list_items WHERE rowid IN (" +
            "SELECT MIN(rowid) FROM product_list_items WHERE store_id = :storeId AND category_id = :categoryId AND id != :exceptId GROUP BY id" +
            ") ORDER BY position LIMIT :limit",
    )
    fun observeRelated(storeId: String, categoryId: String, exceptId: String, limit: Int): Flow<List<ProductListItemEntity>>

    /** Categorias que já apareceram nos produtos baixados da loja (filtros da tela da loja). */
    @Query("SELECT DISTINCT category_id FROM product_list_items WHERE store_id = :storeId")
    fun observeCategoryIds(storeId: String): Flow<List<String>>

    /** Primeiros itens de uma lista (vitrines da Início), sem paginação. */
    @Query("SELECT * FROM product_list_items WHERE list_key = :listKey ORDER BY position LIMIT :limit")
    fun observeFirst(listKey: String, limit: Int): Flow<List<ProductListItemEntity>>

    @Query("SELECT COALESCE(MAX(position), -1) FROM product_list_items WHERE list_key = :listKey")
    suspend fun maxPosition(listKey: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<ProductListItemEntity>)

    @Query("DELETE FROM product_list_items WHERE list_key = :listKey")
    suspend fun clearList(listKey: String)

    @Query("DELETE FROM product_list_items WHERE list_key IN (:listKeys)")
    suspend fun clearLists(listKeys: List<String>)
}

@Dao
interface ListStateDao {
    @Query("SELECT * FROM list_state WHERE list_key = :listKey")
    suspend fun get(listKey: String): ListStateEntity?

    @Upsert
    suspend fun upsert(state: ListStateEntity)

    @Query("SELECT list_key FROM list_state WHERE updated_at < :before")
    suspend fun keysOlderThan(before: Long): List<String>

    @Query("DELETE FROM list_state WHERE list_key IN (:listKeys)")
    suspend fun delete(listKeys: List<String>)
}
