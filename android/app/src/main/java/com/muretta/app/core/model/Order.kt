package com.muretta.app.core.model

import androidx.compose.runtime.Immutable

/** Status do pedido no servidor, com o texto que a pessoa vê. */
enum class OrderStatus(val id: String, val title: String, val step: Int) {
    Placed("placed", "Pedido enviado", 0),
    Accepted("accepted", "Loja aceitou", 1),
    Preparing("preparing", "Separando os itens", 2),
    OutForDelivery("out_for_delivery", "Saiu para entrega", 3),
    Delivered("delivered", "Entregue", 4),
    Canceled("canceled", "Cancelado", -1),
    Rejected("rejected", "Recusado pela loja", -1),
    ;

    val isActive: Boolean get() = step in 0..3
    val isFinished: Boolean get() = !isActive

    companion object {
        /** As etapas da linha do tempo, na ordem. */
        val Flow = listOf(Placed, Accepted, Preparing, OutForDelivery, Delivered)
        fun fromId(id: String?): OrderStatus = entries.firstOrNull { it.id == id } ?: Placed
    }
}

/** Pagamento fora do app no piloto (Pix, dinheiro ou cartão na entrega). */
enum class PaymentMethod(val id: String, val title: String, val subtitle: String) {
    Pix("pix_on_delivery", "Pix na entrega", "O entregador mostra o QR Code"),
    Cash("cash", "Dinheiro", "Diga se precisa de troco"),
    Card("card_on_delivery", "Cartão na entrega", "Débito ou crédito na maquininha"),
    ;

    companion object {
        fun fromId(id: String?): PaymentMethod? = entries.firstOrNull { it.id == id }
    }
}

/** Se faltar algum item na loja. */
enum class SubstitutionPolicy(val id: String, val title: String) {
    Call("call", "Me avisar antes"),
    Similar("similar", "Trocar por um parecido"),
    Remove("remove", "Tirar o item do pedido"),
    ;

    companion object {
        fun fromId(id: String?): SubstitutionPolicy = entries.firstOrNull { it.id == id } ?: Call
    }
}

/** "Reportar problema" no pedido. */
enum class IssueKind(val id: String, val title: String, val aboutItem: Boolean) {
    MissingItem("missing_item", "Faltou item", true),
    WrongItem("wrong_item", "Item errado", true),
    Damaged("damaged", "Chegou danificado", true),
    Late("late", "Atrasou", false),
    Other("other", "Outro problema", false),
    ;

    companion object {
        fun fromId(id: String?): IssueKind = entries.firstOrNull { it.id == id } ?: Other
    }
}

/** Cotação do servidor para o carrinho (o que vale é sempre o valor do servidor). */
@Immutable
data class Quote(
    val subtotalCents: Int,
    val deliveryFeeCents: Int,
    val totalCents: Int,
    val byCar: Boolean,
    val etaMinutes: Int?,
    val promisedAtMillis: Long?,
    val missingForFreeDeliveryCents: Int?,
    val outOfStock: List<String>,
    val problems: List<String>,
) {
    val canOrder: Boolean get() = problems.isEmpty()
}

@Immutable
data class OrderSummary(
    val id: String,
    val storeId: String,
    val storeName: String,
    val status: OrderStatus,
    val totalCents: Int,
    val promisedAtMillis: Long?,
    val createdAtMillis: Long?,
    val rating: Int?,
)

@Immutable
data class OrderLine(val productId: String, val name: String, val unit: String, val unitPriceCents: Int, val qty: Int)

@Immutable
data class OrderEvent(val status: OrderStatus, val atMillis: Long?)

@Immutable
data class OrderDetail(
    val id: String,
    val storeId: String,
    val storeName: String,
    val status: OrderStatus,
    val subtotalCents: Int,
    val deliveryFeeCents: Int,
    val totalCents: Int,
    val payment: PaymentMethod?,
    val changeForCents: Int?,
    val notes: String?,
    val promisedAtMillis: Long?,
    val deliveredAtMillis: Long?,
    val createdAtMillis: Long?,
    val byCar: Boolean,
    val substitution: SubstitutionPolicy,
    val addressLine: String,
    val addressDetail: String,
    val onTime: Boolean?,
    val items: List<OrderLine>,
    val events: List<OrderEvent>,
    val rating: Int?,
    val issues: List<IssueKind>,
) {
    /** Depois que saiu para entrega (antes disso, dá para cancelar ou falar com a loja). */
    val canReport: Boolean get() = status == OrderStatus.OutForDelivery || status == OrderStatus.Delivered
    val canCancel: Boolean get() = status == OrderStatus.Placed
    val canReview: Boolean get() = status == OrderStatus.Delivered && rating == null
}
