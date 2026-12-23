package com.muretta.app.core.data

import android.content.Context
import com.muretta.app.core.di.AppScope
import com.muretta.app.core.model.Address
import com.muretta.app.core.model.Cart
import com.muretta.app.core.model.IssueKind
import com.muretta.app.core.model.OrderDetail
import com.muretta.app.core.model.OrderEvent
import com.muretta.app.core.model.OrderLine
import com.muretta.app.core.model.OrderStatus
import com.muretta.app.core.model.OrderSummary
import com.muretta.app.core.model.PaymentMethod
import com.muretta.app.core.model.Quote
import com.muretta.app.core.model.SubstitutionPolicy
import com.muretta.app.core.network.AppError
import com.muretta.app.core.network.CreateOrderRequest
import com.muretta.app.core.network.IssueRequest
import com.muretta.app.core.network.LiveStatusDto
import com.muretta.app.core.network.OrderDetailDto
import com.muretta.app.core.network.OrderItemInput
import com.muretta.app.core.network.OrderSummaryDto
import com.muretta.app.core.network.QuoteDto
import com.muretta.app.core.network.QuoteRequest
import com.muretta.app.core.network.ReviewRequest
import com.muretta.app.core.network.ServerConfig
import com.muretta.app.core.network.MurettaApi
import com.muretta.app.core.network.toAppError
import com.muretta.app.core.session.SessionStore
import com.muretta.app.core.util.Time
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.channelFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

/** Resultado de "Fazer pedido". */
sealed interface PlaceResult {
    data class Placed(val orderId: String) : PlaceResult
    /** O servidor recusou (loja fechou, acabou o estoque...): nada foi criado. */
    data class Refused(val error: AppError) : PlaceResult
    /** A conexão caiu no meio e não deu para conferir: o pedido pode ter chegado. */
    data object Unknown : PlaceResult
}

/**
 * Pedidos. Regras de segurança (as mesmas do iOS):
 * - POST /v1/orders nunca é repetido sozinho. Se a conexão cair no meio, o app confere
 *   GET /v1/orders antes de deixar a pessoa tentar de novo (evita pedido em dobro).
 * - A lista e os detalhes ficam guardados no aparelho: Pedidos abre sem internet.
 * - Acompanhamento ao vivo por WebSocket; se cair, consulta a cada 15 s.
 */
@Singleton
class OrderRepository @Inject constructor(
    @ApplicationContext context: Context,
    private val api: MurettaApi,
    private val json: Json,
    okHttp: OkHttpClient,
    private val sessions: SessionStore,
    private val addresses: AddressRepository,
    @AppScope private val scope: CoroutineScope,
) {
    private val file = context.filesDir.resolve("pedidos.json")

    // WebSocket: sem limite de leitura (fica aberto esperando), com ping para atravessar operadoras.
    private val liveClient = okHttp.newBuilder()
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .callTimeout(0, TimeUnit.MILLISECONDS)
        .pingInterval(25, TimeUnit.SECONDS)
        .build()

    private val state = MutableStateFlow<Stored?>(null)

    /** null = lendo o aparelho. */
    val orders: Flow<List<OrderSummary>?> = state.map { s -> s?.list?.map { it.toModel() } }.distinctUntilChanged()

    /** Produtos dos pedidos entregues, do mais novo ao mais antigo ("Peça de novo" na Início). */
    val deliveredProductIds: Flow<List<String>> = state.map { s ->
        s?.details?.values.orEmpty()
            .filter { OrderStatus.fromId(it.status) == OrderStatus.Delivered }
            .sortedByDescending { it.createdAt }
            .flatMap { o -> o.items.map { it.productId } }
            .distinct()
    }.distinctUntilChanged()

    fun observeOrder(id: String): Flow<OrderDetail?> =
        state.map { s -> s?.details?.get(id)?.toModel() }.distinctUntilChanged()

    init {
        scope.launch(Dispatchers.IO) {
            state.value = runCatching { json.decodeFromString<Stored>(file.readText()) }.getOrNull() ?: Stored()
        }
        // Saiu da conta: os pedidos eram dela, então somem do aparelho.
        scope.launch {
            var had = false
            sessions.session.map { it?.token }.distinctUntilChanged().collect { token ->
                if (token != null) had = true else if (had) save(Stored())
            }
        }
    }

    suspend fun refreshOrders(): Result<Unit> = suspendRunCatching {
        val list = api.orders().orders
        update { it.copy(list = list) }
    }

    suspend fun refreshOrder(id: String): Result<Unit> = suspendRunCatching {
        val detail = api.order(id).order
        update { s ->
            val details = (s.details + (id to detail)).entries.sortedByDescending { it.value.createdAt }.take(MAX_DETAILS).associate { it.toPair() }
            // A linha da lista acompanha o detalhe (status novo aparece na lista sem outro pedido).
            val list = s.list.map { if (it.id == id) it.copy(status = detail.status, totalCents = detail.totalCents) else it }
            s.copy(details = details, list = list)
        }
    }

    /** Endereço precisa existir no servidor para cotar e pedir: envia agora se ainda não foi. */
    private suspend fun serverAddressId(address: Address): String {
        address.remoteId?.let { return it }
        addresses.syncPending().getOrThrow()
        return addresses.addresses.map { list -> list.firstOrNull { it.id == address.id }?.remoteId }.first()
            ?: throw IllegalStateException("address_not_synced")
    }

    suspend fun quote(cart: Cart, address: Address): Result<Quote> = suspendRunCatching {
        val store = cart.store ?: error("empty_cart")
        api.quote(QuoteRequest(store.id, serverAddressId(address), cart.items.map { OrderItemInput(it.productId, it.quantity) }))
            .quote.toModel()
    }

    suspend fun place(
        cart: Cart,
        address: Address,
        payment: PaymentMethod,
        substitution: SubstitutionPolicy,
        changeForCents: Int?,
        notes: String?,
        expectedTotalCents: Int,
    ): PlaceResult {
        val store = cart.store ?: return PlaceResult.Refused(AppError.Unknown)
        val startedAt = System.currentTimeMillis()
        val addressId = try {
            serverAddressId(address)
        } catch (e: Exception) {
            return PlaceResult.Refused(e.toAppError())
        }
        return try {
            val created = api.createOrder(
                CreateOrderRequest(
                    storeId = store.id,
                    addressId = addressId,
                    paymentMethod = payment.id,
                    substitutionPolicy = substitution.id,
                    items = cart.items.map { OrderItemInput(it.productId, it.quantity) },
                    changeForCents = changeForCents.takeIf { payment == PaymentMethod.Cash },
                    notes = notes?.trim()?.takeIf { it.isNotEmpty() }?.take(300),
                ),
            )
            scope.launch { refreshOrders(); refreshOrder(created.id) }
            PlaceResult.Placed(created.id)
        } catch (e: Exception) {
            val error = e.toAppError()
            if (!error.isConnectivity) return PlaceResult.Refused(error)
            findJustPlaced(store.id, expectedTotalCents, startedAt)
        }
    }

    /**
     * A conexão caiu durante o envio: o servidor pode ter criado o pedido. Procura um pedido da
     * mesma loja, com o mesmo total, criado agora há pouco.
     */
    suspend fun findJustPlaced(storeId: String, totalCents: Int, startedAt: Long): PlaceResult {
        val list = suspendRunCatching { api.orders().orders }.getOrNull() ?: return PlaceResult.Unknown
        update { it.copy(list = list) }
        return matchJustPlaced(list, storeId, totalCents, startedAt)?.let { PlaceResult.Placed(it.id) }
            ?: PlaceResult.Refused(AppError.Offline)
    }

    suspend fun cancel(id: String): Result<Unit> = suspendRunCatching {
        api.cancelOrder(id)
        refreshOrder(id)
    }

    suspend fun review(id: String, rating: Int): Result<Unit> = suspendRunCatching {
        api.reviewOrder(id, ReviewRequest(rating.coerceIn(1, 5)))
        refreshOrder(id)
    }

    /** "Reportar problema": a loja vê na hora em Minha loja. */
    suspend fun reportIssue(id: String, kind: IssueKind, productId: String?, description: String): Result<Unit> = suspendRunCatching {
        api.reportIssue(id, IssueRequest(kind.id, productId, description.trim().takeIf { it.isNotEmpty() }))
        refreshOrder(id)
    }

    /**
     * Avisos de mudança de status. Emite quando chega uma mudança pelo WebSocket, ou a cada 15 s
     * enquanto o WebSocket estiver fora (internet ruim, operadora que derruba conexão parada).
     */
    fun liveUpdates(id: String): Flow<Unit> = channelFlow {
        while (isActive) {
            val opened = webSocket(id).let { messages ->
                var any = false
                messages.collect { event ->
                    when (event) {
                        LiveEvent.Open -> any = true
                        LiveEvent.Changed -> send(Unit)
                    }
                }
                any
            }
            send(Unit) // caiu: confere o status na volta
            delay(if (opened) 2_000 else POLL_MS)
        }
    }

    private sealed interface LiveEvent {
        data object Open : LiveEvent
        data object Changed : LiveEvent
    }

    /** Uma conexão WebSocket; o Flow termina quando ela fecha ou falha. */
    private fun webSocket(id: String): Flow<LiveEvent> = callbackFlow {
        val request = Request.Builder().url("${ServerConfig.PLACEHOLDER_URL}v1/orders/$id/live").build()
        val socket = liveClient.newWebSocket(
            request,
            object : WebSocketListener() {
                override fun onOpen(webSocket: WebSocket, response: Response) {
                    trySend(LiveEvent.Open)
                }

                override fun onMessage(webSocket: WebSocket, text: String) {
                    if (runCatching { json.decodeFromString<LiveStatusDto>(text) }.isSuccess) trySend(LiveEvent.Changed)
                }

                override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                    close()
                }

                override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                    close()
                }
            },
        )
        awaitClose { socket.cancel() }
    }

    private suspend fun update(change: (Stored) -> Stored) {
        val current = state.value ?: Stored()
        save(change(current))
    }

    private suspend fun save(value: Stored) {
        state.value = value
        withContext(Dispatchers.IO) {
            runCatching {
                val tmp = file.resolveSibling("pedidos.json.tmp")
                tmp.writeText(json.encodeToString(Stored.serializer(), value))
                tmp.renameTo(file)
            }
        }
    }

    @Serializable
    private data class Stored(
        val list: List<OrderSummaryDto> = emptyList(),
        val details: Map<String, OrderDetailDto> = emptyMap(),
    )

    companion object {
        private const val MAX_DETAILS = 30
        private const val POLL_MS = 15_000L
        /** Relógio do celular pode estar adiantado em relação ao servidor. */
        private const val CLOCK_SLACK_MS = 5 * 60_000L

        /** Pedido da mesma loja, com o mesmo total, criado depois que a pessoa tocou em "Fazer pedido". */
        fun matchJustPlaced(list: List<OrderSummaryDto>, storeId: String, totalCents: Int, startedAt: Long): OrderSummaryDto? =
            list.firstOrNull { o ->
                o.storeId == storeId && o.totalCents == totalCents && (Time.parseIso(o.createdAt) ?: 0L) >= startedAt - CLOCK_SLACK_MS
            }
    }
}

fun QuoteDto.toModel() = Quote(
    subtotalCents = subtotalCents,
    deliveryFeeCents = deliveryFeeCents,
    totalCents = totalCents,
    byCar = vehicle == "carro",
    etaMinutes = etaMinutes,
    promisedAtMillis = Time.parseIso(promisedAt),
    missingForFreeDeliveryCents = missingForFreeDeliveryCents,
    outOfStock = outOfStock,
    problems = problems,
)

fun OrderSummaryDto.toModel() = OrderSummary(
    id = id,
    storeId = storeId,
    storeName = storeName ?: "Loja",
    status = OrderStatus.fromId(status),
    totalCents = totalCents,
    promisedAtMillis = Time.parseIso(promisedAt),
    createdAtMillis = Time.parseIso(createdAt),
    rating = rating,
)

fun OrderDetailDto.toModel(): OrderDetail {
    val a = deliveryAddress
    return OrderDetail(
        id = id,
        storeId = storeId,
        storeName = storeName ?: "Loja",
        status = OrderStatus.fromId(status),
        subtotalCents = subtotalCents,
        deliveryFeeCents = deliveryFeeCents,
        totalCents = totalCents,
        payment = PaymentMethod.fromId(paymentMethod),
        changeForCents = changeForCents,
        notes = notes,
        promisedAtMillis = Time.parseIso(promisedAt),
        deliveredAtMillis = Time.parseIso(deliveredAt),
        createdAtMillis = Time.parseIso(createdAt),
        byCar = vehicle == "carro",
        substitution = SubstitutionPolicy.fromId(substitutionPolicy),
        addressLine = listOfNotNull(a?.street, a?.number).filter { it.isNotBlank() }.joinToString(", "),
        addressDetail = listOfNotNull(a?.complement, a?.district, a?.city).filter { it.isNotBlank() }.joinToString(" · "),
        onTime = onTime,
        items = items.map { OrderLine(it.productId, it.name, it.unit, it.unitPriceCents, it.qty) },
        events = events.map { OrderEvent(OrderStatus.fromId(it.status), Time.parseIso(it.createdAt)) },
        rating = review?.rating?.takeIf { it > 0 },
        issues = issues.map { IssueKind.fromId(it.kind) },
    )
}
