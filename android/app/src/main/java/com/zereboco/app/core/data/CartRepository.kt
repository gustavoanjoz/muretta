package com.zereboco.app.core.data

import androidx.room.withTransaction
import com.zereboco.app.core.model.Cart
import com.zereboco.app.core.model.CartItem
import com.zereboco.app.core.model.CartStore
import com.zereboco.app.core.model.Product
import com.zereboco.app.core.model.Store
import com.zereboco.app.core.userdb.CartItemEntity
import com.zereboco.app.core.userdb.CartStoreEntity
import com.zereboco.app.core.userdb.UserDatabase
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import javax.inject.Inject
import javax.inject.Singleton

/** Resultado de adicionar ao carrinho. */
sealed interface AddToCartResult {
    data class Added(val quantityInCart: Int) : AddToCartResult

    /** O carrinho tem itens de outra loja: perguntar antes de trocar. */
    data class OtherStore(val currentStoreName: String) : AddToCartResult
}

/** Carrinho guardado no aparelho (não some ao fechar o app nem sem internet). */
@Singleton
class CartRepository @Inject constructor(private val db: UserDatabase) {
    private val dao = db.cartDao()

    val cart: Flow<Cart> = combine(dao.observeStore(), dao.observeItems()) { store, items ->
        Cart(store?.toModel(), items.map { it.toModel() })
    }.distinctUntilChanged()

    /** Adiciona [quantity]; se o carrinho é de outra loja, não mexe e devolve [AddToCartResult.OtherStore]. */
    suspend fun add(product: Product, store: Store, quantity: Int, now: Long = System.currentTimeMillis()): AddToCartResult =
        db.withTransaction {
            val current = dao.store()
            if (current != null && current.storeId != store.id && dao.count() > 0) {
                return@withTransaction AddToCartResult.OtherStore(current.name)
            }
            dao.upsertStore(store.toEntity())
            val existing = dao.item(product.id)
            val newQuantity = ((existing?.quantity ?: 0) + quantity).coerceIn(1, Cart.MAX_QUANTITY)
            dao.upsertItem(product.toEntity(newQuantity, existing?.addedAt ?: now))
            AddToCartResult.Added(newQuantity)
        }

    /** Esvazia o carrinho da outra loja e adiciona este produto. */
    suspend fun replaceWith(product: Product, store: Store, quantity: Int): AddToCartResult {
        db.withTransaction { dao.clear() }
        return add(product, store, quantity)
    }

    suspend fun setQuantity(productId: String, quantity: Int) {
        if (quantity <= 0) dao.deleteItemAndMaybeStore(productId)
        else dao.setQuantity(productId, quantity.coerceAtMost(Cart.MAX_QUANTITY))
    }

    suspend fun clear() = dao.clear()

    private fun CartItemEntity.toModel() =
        CartItem(productId, storeId, categoryId, name, unit, priceCents, imageUrl, quantity)

    private fun CartStoreEntity.toModel() =
        CartStore(storeId, name, brandColor, etaMinutes, deliveryFeeCents, minOrderCents, freeDeliveryOverCents, isOpen)

    private fun Store.toEntity() = CartStoreEntity(
        storeId = id, name = name, brandColor = brandColor, etaMinutes = etaMinutes,
        deliveryFeeCents = deliveryFeeCents, minOrderCents = minOrderCents,
        freeDeliveryOverCents = freeDeliveryOverCents, isOpen = isOpen,
    )

    private fun Product.toEntity(quantity: Int, addedAt: Long) = CartItemEntity(
        productId = id, storeId = storeId, categoryId = categoryId, name = name, unit = unit,
        priceCents = priceCents, imageUrl = imageUrl, quantity = quantity, addedAt = addedAt,
    )
}
