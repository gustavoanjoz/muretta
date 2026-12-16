package com.zereboco.app.core.data

import com.zereboco.app.core.di.AppScope
import com.zereboco.app.core.model.Address
import com.zereboco.app.core.model.AddressDraft
import com.zereboco.app.core.model.GeoPoint
import com.zereboco.app.core.model.PlaceType
import com.zereboco.app.core.network.AddressDto
import com.zereboco.app.core.network.NewAddressRequest
import com.zereboco.app.core.network.ZeRebocoApi
import com.zereboco.app.core.session.SessionStore
import com.zereboco.app.core.userdb.AddressDao
import com.zereboco.app.core.userdb.AddressEntity
import com.zereboco.app.core.userdb.UserDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

/** O CEP não existe ou o serviço de CEP não respondeu. */
class CepNotFound : Exception("cep_not_found")

/**
 * Endereços: o aparelho é a fonte (funciona sem conta e sem internet); com conta, cada endereço
 * também vai para o servidor (o pedido precisa dele lá). Enviar falhou → tenta de novo na
 * próxima abertura ou quando a pessoa entrar, nunca em laço.
 */
@Singleton
class AddressRepository @Inject constructor(
    db: UserDatabase,
    private val api: ZeRebocoApi,
    private val settings: SettingsRepository,
    private val sessions: SessionStore,
    @AppScope private val scope: CoroutineScope,
) {
    private val dao: AddressDao = db.addressDao()
    private val syncLock = Mutex()

    val addresses: Flow<List<Address>> = dao.observeAll().map { list -> list.map { it.toModel() } }

    /** Endereço de entrega: o escolhido, ou o primeiro; null = ainda não informou. */
    private val selectedFlow: Flow<Address?> = combine(addresses, settings.selectedAddressId) { list, id ->
        list.firstOrNull { it.id == id } ?: list.firstOrNull()
    }.distinctUntilChanged()

    val selected: StateFlow<Address?> = selectedFlow.stateIn(scope, SharingStarted.Eagerly, null)

    /**
     * Ponto usado pelo catálogo (lojas perto, frete). Sem endereço: centro de SP, como no iOS e no RN.
     * Só emite depois de ler o banco: nunca busca lojas de um ponto provisório (gastaria dados à toa).
     */
    val point: Flow<GeoPoint> = selectedFlow.map { it?.point ?: GeoPoint.Default }.distinctUntilChanged()

    init {
        // Entrou (ou abriu o app com conta): envia e traz endereços. Saiu: os endereços ficam no
        // aparelho, mas deixam de apontar para a conta antiga (vão para a próxima conta que entrar).
        scope.launch {
            var hadSession = false
            sessions.session.map { it?.token }.distinctUntilChanged().collect { token ->
                if (token != null) {
                    hadSession = true
                    syncPending()
                } else if (hadSession) {
                    dao.clearRemoteIds()
                }
            }
        }
    }

    suspend fun currentPoint(): GeoPoint = selected.value?.point ?: dao.all().firstOrNull()?.let { GeoPoint(it.lat, it.lng) } ?: GeoPoint.Default

    suspend fun select(id: String) = settings.setSelectedAddressId(id)

    /** Guarda no aparelho na hora, escolhe como endereço de entrega e envia ao servidor em segundo plano. */
    suspend fun save(address: Address): Address {
        val local = if (address.id.isBlank()) address.copy(id = UUID.randomUUID().toString()) else address
        dao.upsert(local.toEntity(System.currentTimeMillis()))
        settings.setSelectedAddressId(local.id)
        scope.launch { syncPending() }
        return local
    }

    suspend fun delete(address: Address) {
        dao.delete(address.id)
        if (settings.selectedAddressId.first() == address.id) settings.setSelectedAddressId(null)
        val remote = address.remoteId ?: return
        // Sem internet, o endereço some daqui e fica no servidor; não atrapalha (é só uma sobra).
        scope.launch { suspendRunCatching { api.deleteAddress(remote) } }
    }

    /**
     * Com conta: envia os endereços ainda não enviados e traz os do servidor que faltam aqui
     * (ex.: cadastrados no iPhone). Chamado ao abrir o app, ao entrar e depois de salvar.
     */
    suspend fun syncPending(): Result<Unit> = syncLock.withLock {
        suspendRunCatching {
            if (sessions.token() == null) return@suspendRunCatching
            val local = dao.all()
            for (entity in local.filter { it.remoteId == null }) {
                val id = api.addAddress(entity.toRequest()).id
                dao.setRemoteId(entity.id, id)
            }
            val known = dao.all().mapNotNull { it.remoteId }.toSet()
            api.addresses().addresses
                .filter { it.id !in known && it.lat != null && it.lng != null }
                .forEach { dto -> dao.upsert(dto.toEntity()) }
        }
    }

    /** CEP → rua, bairro, cidade e o ponto no mapa (se o aparelho souber achar). */
    suspend fun lookupCep(cep: String, locate: suspend (String) -> GeoPoint?): Result<AddressDraft> = suspendRunCatching {
        val digits = cep.filter(Char::isDigit)
        require(digits.length == 8) { "cep" }
        val r = api.viaCep("https://viacep.com.br/ws/$digits/json/")
        if (r.erro == true || r.localidade.isNullOrBlank()) throw CepNotFound()
        val draft = AddressDraft(
            street = r.logradouro.orEmpty(),
            district = r.bairro.orEmpty(),
            city = r.localidade,
            state = r.uf.orEmpty(),
            cep = digits,
        )
        val point = locate(geocodeQuery(draft))
        draft.copy(lat = point?.lat, lng = point?.lng)
    }

    companion object {
        fun geocodeQuery(d: AddressDraft): String =
            listOf(listOf(d.street, d.number).filter { it.isNotBlank() }.joinToString(", "), d.district, d.city, d.state, "Brasil")
                .filter { it.isNotBlank() }
                .joinToString(", ")
    }
}

private fun AddressEntity.toModel() = Address(
    id = id,
    remoteId = remoteId,
    street = street,
    number = number,
    complement = complement,
    district = district,
    city = city,
    state = state,
    cep = cep,
    lat = lat,
    lng = lng,
    reference = reference,
    placeType = PlaceType.fromId(placeType),
    recipientName = recipientName,
    recipientPhone = recipientPhone,
)

private fun Address.toEntity(createdAt: Long) = AddressEntity(
    id = id,
    remoteId = remoteId,
    street = street.trim(),
    number = number.trim(),
    complement = complement?.trim()?.takeIf { it.isNotEmpty() },
    district = district.trim(),
    city = city.trim(),
    state = state.trim().uppercase(),
    cep = cep.filter(Char::isDigit),
    lat = lat,
    lng = lng,
    reference = reference?.trim()?.takeIf { it.isNotEmpty() },
    placeType = placeType.id,
    recipientName = recipientName?.trim()?.takeIf { it.isNotEmpty() },
    recipientPhone = recipientPhone?.filter(Char::isDigit)?.takeIf { it.isNotEmpty() },
    createdAt = createdAt,
)

private fun AddressEntity.toRequest() = NewAddressRequest(
    label = PlaceType.fromId(placeType).title,
    street = street,
    number = number,
    complement = complement,
    district = district,
    city = city,
    state = state,
    cep = cep,
    lat = lat,
    lng = lng,
    recipientName = recipientName,
    recipientPhone = recipientPhone,
    reference = reference,
    placeType = placeType,
)

private fun AddressDto.toEntity() = AddressEntity(
    id = UUID.randomUUID().toString(),
    remoteId = id,
    street = street,
    number = number,
    complement = complement,
    district = district,
    city = city,
    state = state,
    cep = cep.filter(Char::isDigit),
    lat = lat ?: 0.0,
    lng = lng ?: 0.0,
    reference = reference,
    placeType = PlaceType.fromId(placeType).id,
    recipientName = recipientName,
    recipientPhone = recipientPhone,
    createdAt = System.currentTimeMillis(),
)
