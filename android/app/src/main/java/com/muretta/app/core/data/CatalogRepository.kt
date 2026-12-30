package com.muretta.app.core.data

import androidx.paging.Pager
import androidx.paging.PagingConfig
import androidx.paging.PagingData
import androidx.paging.map
import androidx.room.withTransaction
import com.muretta.app.core.database.CategoryEntity
import com.muretta.app.core.database.ListStateEntity
import com.muretta.app.core.database.ProductListItemEntity
import com.muretta.app.core.database.StoreListItemEntity
import com.muretta.app.core.database.MurettaDatabase
import com.muretta.app.core.database.toModel
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.GeoPoint
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.network.AppError
import com.muretta.app.core.network.ProductDto
import com.muretta.app.core.network.ServerConfig
import com.muretta.app.core.network.StoreDto
import com.muretta.app.core.network.MurettaApi
import com.muretta.app.core.util.fold
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Catálogo (lojas, categorias e produtos) com cache offline.
 * As telas observam o banco; a rede só preenche o banco.
 */
@Singleton
class CatalogRepository @Inject constructor(
    private val db: MurettaDatabase,
    private val api: MurettaApi,
    private val server: ServerConfig,
) {
    // ---- Categorias ----

    /** Categorias do servidor; antes do primeiro download, as 9 do app (a Início nunca abre vazia). */
    fun observeCategories(): Flow<List<Category>> = db.categoryDao().observeAll().map { cached ->
        if (cached.isEmpty()) DefaultCategories else cached.map { it.toModel() }
    }

    suspend fun refreshCategories(): Result<Unit> = suspendRunCatching {
        val remote = api.categories().categories
        if (remote.isNotEmpty()) {
            db.categoryDao().replaceAll(remote.mapIndexed { i, c -> CategoryEntity(c.id, c.name, i) })
        }
    }

    // ---- Lojas ----

    private fun nearbyKey(point: GeoPoint) = "nearby:${point.cacheKey}"

    /** Loja da Início: a primeira aberta que entrega no ponto, entre as já baixadas. */
    fun observeHomeStoreId(point: GeoPoint): Flow<String?> = db.storeDao().observeFirstOpen(nearbyKey(point)).distinctUntilChanged()

    fun nearbyStores(point: GeoPoint): Flow<PagingData<Store>> {
        val listKey = nearbyKey(point)
        return Pager(
            config = PagingConfig(
                pageSize = STORES_PAGE,
                initialLoadSize = STORES_PAGE,
                prefetchDistance = 6,
                enablePlaceholders = false,
                // Libera da memória as páginas que ficaram muito para trás (aparelhos com pouca RAM).
                maxSize = 120,
            ),
            remoteMediator = object : OffsetRemoteMediator<StoreDto, StoreListItemEntity>(db, listKey, STORES_MAX_AGE) {
                override suspend fun fetch(offset: Int, pageSize: Int): OffsetPage<StoreDto> {
                    val r = api.nearbyStores(point.lat, point.lng, offset, pageSize.coerceAtMost(50))
                    return OffsetPage(r.stores, r.nextOffset)
                }
                override suspend fun clear(listKey: String) = db.storeDao().clearList(listKey)
                override suspend fun maxPosition(listKey: String) = db.storeDao().maxPosition(listKey)
                override suspend fun insert(listKey: String, startPosition: Int, items: List<StoreDto>) =
                    db.storeDao().insertAll(items.mapIndexed { i, s -> s.toEntity(listKey, startPosition + i) })
            },
            pagingSourceFactory = { db.storeDao().pagingSource(listKey) },
        ).flow.map { data -> data.map { it.toModel() } }
    }

    fun observeStore(id: String): Flow<Store?> = db.storeDao().observe(id).map { it?.toModel() }

    /** Lojas já baixadas, pelo id (foto e cor da loja nos Pedidos). */
    fun observeStores(ids: Set<String>): Flow<Map<String, Store>> =
        db.storeDao().observeByIds(ids.toList()).map { list -> list.associate { it.id to it.toModel() } }.distinctUntilChanged()

    /** Busca a loja no servidor (link direto para uma loja que ainda não está no cache). */
    suspend fun fetchStore(id: String, point: GeoPoint?): Result<Store> = suspendRunCatching {
        val entity = api.store(id, point?.lat, point?.lng).store.toEntity("store:$id", 0)
        db.withTransaction {
            db.storeDao().insertAll(listOf(entity))
            db.listStateDao().upsert(ListStateEntity("store:$id", null, System.currentTimeMillis()))
        }
        entity.toModel()
    }

    // ---- Produtos ----

    private fun productsKey(storeId: String, categoryId: String?, q: String?) = buildString {
        append("products:").append(storeId)
        if (categoryId != null) append("|c=").append(categoryId)
        if (q != null) append("|q=").append(q.lowercase())
    }

    fun observeProduct(id: String): Flow<Product?> = db.productDao().observe(id).map { it?.toModel() }

    /** Outros produtos da mesma loja e categoria, já baixados (não faz pedido extra). */
    fun observeRelated(product: Product, limit: Int = 8): Flow<List<Product>> =
        db.productDao().observeRelated(product.storeId, product.categoryId, product.id, limit)
            .map { list -> list.map { it.toModel() } }
            .distinctUntilChanged()

    /** Categorias da loja, na ordem do app, a partir dos produtos já baixados dela. */
    fun observeStoreCategories(storeId: String): Flow<List<Category>> =
        combine(db.productDao().observeCategoryIds(storeId).distinctUntilChanged(), observeCategories()) { ids, all ->
            all.filter { it.id in ids }
        }.distinctUntilChanged()

    /** Primeira página da vitrine da loja (vitrines da Início), do cache. */
    fun observeStoreShelf(storeId: String, limit: Int = PRODUCTS_PAGE * 2): Flow<List<Product>> =
        db.productDao().observeFirst(productsKey(storeId, null, null), limit).map { list -> list.map { it.toModel() } }

    /**
     * Atualiza a primeira página da vitrine se estiver velha (ou se [force]). Troca a lista inteira
     * numa transação, como o puxar para atualizar da tela da loja.
     */
    suspend fun refreshStoreShelf(storeId: String, force: Boolean = false): Result<Unit> = suspendRunCatching {
        val key = productsKey(storeId, null, null)
        val state = db.listStateDao().get(key)
        if (!force && state != null && System.currentTimeMillis() - state.updatedAt < PRODUCTS_MAX_AGE) return@suspendRunCatching
        val page = api.storeProducts(storeId, 0)
        db.withTransaction {
            db.productDao().clearList(key)
            db.productDao().insertAll(page.products.mapIndexed { i, p -> p.toEntity(key, i, storeId) })
            db.listStateDao().upsert(ListStateEntity(key, page.nextOffset, System.currentTimeMillis()))
        }
    }

    fun storeProducts(storeId: String, categoryId: String? = null, query: String? = null): Flow<PagingData<Product>> {
        val q = query?.trim()?.takeIf { it.isNotEmpty() }
        val listKey = productsKey(storeId, categoryId, q)
        return Pager(
            config = PagingConfig(
                pageSize = PRODUCTS_PAGE,
                initialLoadSize = PRODUCTS_PAGE,
                prefetchDistance = 10,
                enablePlaceholders = false,
                maxSize = 150,
            ),
            remoteMediator = object : OffsetRemoteMediator<ProductDto, ProductListItemEntity>(
                db, listKey, if (q != null) SEARCH_MAX_AGE else PRODUCTS_MAX_AGE,
            ) {
                override suspend fun fetch(offset: Int, pageSize: Int): OffsetPage<ProductDto> {
                    val r = api.storeProducts(storeId, offset, categoryId, q)
                    return OffsetPage(r.products, r.nextOffset)
                }
                override suspend fun clear(listKey: String) = db.productDao().clearList(listKey)
                override suspend fun maxPosition(listKey: String) = db.productDao().maxPosition(listKey)
                override suspend fun insert(listKey: String, startPosition: Int, items: List<ProductDto>) =
                    db.productDao().insertAll(items.mapIndexed { i, p -> p.toEntity(listKey, startPosition + i, storeId) })
            },
            pagingSourceFactory = { db.productDao().pagingSource(listKey) },
        ).flow.map { data -> data.map { it.toModel() } }
    }

    private fun StoreDto.toEntity(listKey: String, position: Int) = StoreListItemEntity(
        listKey = listKey, position = position, id = id, name = name, district = district, city = city,
        distanceKm = distanceKm, deliversHere = deliversHere ?: true, isOpen = isOpen, etaMinutes = etaMinutes,
        deliveryFeeCents = deliveryFeeCents, minOrderCents = minOrderCents,
        freeDeliveryOverCents = freeDeliveryOverCents, brandColor = brandColor,
        logoUrl = logoUrl ?: logoKey?.let { if (it.startsWith("http")) it else server.imageUrl(it) },
    )

    private fun ProductDto.toEntity(listKey: String, position: Int, storeId: String) = ProductListItemEntity(
        listKey = listKey, position = position, id = id, storeId = storeId, categoryId = categoryId,
        name = name, description = description.orEmpty(), brand = brand, unit = unit, priceCents = priceCents,
        stockQty = stockQty, imageUrl = imageUrl ?: imageKey?.let(server::imageUrl),
        searchText = listOfNotNull(name, brand, description).joinToString(" ").fold(),
    )

    /** Busca sem internet no que já foi baixado (resultado de reserva quando o servidor não responde). */
    suspend fun searchCached(storeId: String, query: String, limit: Int = 60): List<Product> {
        val pattern = localPattern(query) ?: return emptyList()
        return db.productDao().searchCached(storeId, pattern, limit).map { it.toModel() }
    }

    companion object {
        const val STORES_PAGE = 20
        const val PRODUCTS_PAGE = 30
        /** Lojas mudam pouco (abrir/fechar, prazo): 10 min sem ir ao servidor. */
        const val STORES_MAX_AGE = 10 * 60_000L
        /** Preço e estoque: 15 min. Puxar para atualizar sempre vai ao servidor. */
        const val PRODUCTS_MAX_AGE = 15 * 60_000L
        const val SEARCH_MAX_AGE = 5 * 60_000L

        /** "Fita  Isolante" → "%fita%isolante%" (termos na ordem digitada, sem acento). */
        fun localPattern(query: String): String? {
            val terms = query.fold().split(Regex("\\s+")).filter { it.isNotEmpty() }.map { it.replace("%", "").replace("_", "") }
            if (terms.isEmpty()) return null
            return terms.joinToString("%", prefix = "%", postfix = "%")
        }

        /** As 9 categorias do app (mesmos ids do backend), para a primeira abertura sem internet. */
        val DefaultCategories = listOf(
            Category("ferramentas", "Ferramentas"),
            Category("eletrica", "Elétrica"),
            Category("hidraulica", "Hidráulica"),
            Category("tintas", "Tintas"),
            Category("ferragens", "Ferragens"),
            Category("iluminacao", "Iluminação"),
            Category("casa", "Casa e Construção"),
            Category("utilidades", "Utilidades"),
            Category("jardim", "Jardim"),
        )
    }
}

/** Resultado de uma atualização para a tela: ok ou o erro que ela sabe mostrar. */
fun Result<*>.appErrorOrNull(): AppError? = exceptionOrNull()?.let { AppError.from(it) }
