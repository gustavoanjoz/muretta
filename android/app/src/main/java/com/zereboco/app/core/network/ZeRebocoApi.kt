package com.zereboco.app.core.network

import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query

/** Rotas da API /v1 usadas pelo app. O endereço do servidor vem de [ServerConfig]. */
interface ZeRebocoApi {
    @GET("v1/categories")
    suspend fun categories(): CategoriesResponse

    /** Todas as lojas por distância, paginadas (20 por página, máx. 50). */
    @GET("v1/stores?scope=all")
    suspend fun nearbyStores(
        @Query("lat") lat: Double,
        @Query("lng") lng: Double,
        @Query("offset") offset: Int,
        @Query("limit") limit: Int,
    ): StoresResponse

    @GET("v1/stores/{id}")
    suspend fun store(
        @Path("id") id: String,
        @Query("lat") lat: Double?,
        @Query("lng") lng: Double?,
    ): StoreResponse

    /** Produtos da loja, 30 por página. `q` usa a busca do servidor (sem acento, com sinônimos). */
    @GET("v1/stores/{id}/products")
    suspend fun storeProducts(
        @Path("id") storeId: String,
        @Query("offset") offset: Int,
        @Query("category") category: String? = null,
        @Query("q") query: String? = null,
    ): ProductsResponse
}
