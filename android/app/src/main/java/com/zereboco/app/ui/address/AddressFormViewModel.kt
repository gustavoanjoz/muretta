package com.zereboco.app.ui.address

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.AddressRepository
import com.zereboco.app.core.data.CepNotFound
import com.zereboco.app.core.location.LocationService
import com.zereboco.app.core.model.Address
import com.zereboco.app.core.model.AddressDraft
import com.zereboco.app.core.model.GeoPoint
import com.zereboco.app.core.model.PlaceType
import com.zereboco.app.core.network.toAppError
import com.zereboco.app.core.util.Masks
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

enum class AddressStep { Find, Details }

/** Campos do formulário (tudo texto, como a pessoa digita; a conversão é no salvar). */
data class AddressFields(
    val cep: String = "",
    val street: String = "",
    val number: String = "",
    val noNumber: Boolean = false,
    val complement: String = "",
    val district: String = "",
    val city: String = "",
    val state: String = "",
    val reference: String = "",
    val placeType: PlaceType = PlaceType.Casa,
    val recipientName: String = "",
    val recipientPhone: String = "",
)

/**
 * Novo endereço em duas etapas: achar (CEP ou localização do aparelho) → completar (número,
 * complemento, referência, tipo de lugar, quem recebe) com o pino no mapa para conferir.
 * Tudo sobrevive ao Android fechar o app no meio (SavedStateHandle).
 */
@HiltViewModel
class AddressFormViewModel @Inject constructor(
    private val saved: SavedStateHandle,
    private val addresses: AddressRepository,
    private val location: LocationService,
) : ViewModel() {
    val step: StateFlow<AddressStep> = saved.getStateFlow(KEY_STEP, AddressStep.Find)

    private val _fields = MutableStateFlow(restoreFields())
    val fields: StateFlow<AddressFields> = _fields.asStateFlow()

    /** Ponto do pino (null = ainda não sabemos onde é). */
    private val _pin = MutableStateFlow(restorePin())
    val pin: StateFlow<GeoPoint?> = _pin.asStateFlow()

    private val _busy = MutableStateFlow<String?>(null)
    /** Texto do que está acontecendo ("Procurando o CEP…"); null = livre. */
    val busy: StateFlow<String?> = _busy.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    private val _saved = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
    val savedEvent: SharedFlow<Unit> = _saved.asSharedFlow()

    private var pinAdjusted: Boolean
        get() = saved[KEY_PIN_ADJUSTED] ?: false
        set(value) { saved[KEY_PIN_ADJUSTED] = value }

    private var cepJob: Job? = null

    fun update(change: (AddressFields) -> AddressFields) {
        val before = _fields.value
        val after = change(before)
        _fields.value = after
        persist(after)
        _error.value = null
        if (step.value == AddressStep.Find && after.cep != before.cep && after.cep.filter(Char::isDigit).length == 8) findCep()
    }

    fun findCep() {
        val cep = _fields.value.cep
        if (cep.filter(Char::isDigit).length != 8) {
            _error.value = "Digite os 8 números do CEP."
            return
        }
        cepJob?.cancel()
        cepJob = viewModelScope.launch {
            _busy.value = "Procurando o CEP…"
            addresses.lookupCep(cep, location::locate)
                .onSuccess { draft ->
                    apply(draft)
                    go(AddressStep.Details)
                }
                .onFailure { e ->
                    _error.value = if (e is CepNotFound) "Não achamos esse CEP. Confira os números ou preencha sem ele." else e.toAppError().message
                }
            _busy.value = null
        }
    }

    /** Chamado depois que a pessoa deu a permissão de localização. */
    fun useMyLocation() {
        if (!location.isEnabled()) {
            _error.value = "A localização do celular está desligada. Ligue nas configurações ou digite o CEP."
            return
        }
        viewModelScope.launch {
            _busy.value = "Procurando onde você está…"
            val point = location.currentPoint()
            if (point == null) {
                _error.value = "Não deu para achar sua localização agora. Digite o CEP."
            } else {
                val draft = location.reverse(point) ?: AddressDraft(lat = point.lat, lng = point.lng)
                apply(draft.copy(lat = point.lat, lng = point.lng))
                pinAdjusted = true // posição veio do GPS: vale mais que a busca pelo nome da rua
                go(AddressStep.Details)
            }
            _busy.value = null
        }
    }

    fun permissionDenied() {
        _error.value = "Sem permissão de localização. Digite o CEP para continuar."
    }

    fun fillManually() = go(AddressStep.Details)

    fun movePin(point: GeoPoint) {
        _pin.value = point
        saved[KEY_LAT] = point.lat
        saved[KEY_LNG] = point.lng
        pinAdjusted = true
    }

    fun back(): Boolean {
        if (step.value == AddressStep.Details) {
            go(AddressStep.Find)
            return true
        }
        return false
    }

    fun canSave(f: AddressFields): Boolean =
        f.street.isNotBlank() && (f.noNumber || f.number.isNotBlank()) && f.district.isNotBlank() &&
            f.city.isNotBlank() && f.state.length == 2 && f.cep.filter(Char::isDigit).length == 8

    fun save() {
        if (_busy.value != null) return
        val f = _fields.value
        val missing = when {
            f.cep.filter(Char::isDigit).length != 8 -> "Falta o CEP (8 números)."
            f.street.isBlank() -> "Falta a rua."
            !f.noNumber && f.number.isBlank() -> "Falta o número. Se não tiver, marque \"Sem número\"."
            f.district.isBlank() -> "Falta o bairro."
            f.city.isBlank() -> "Falta a cidade."
            f.state.length != 2 -> "Falta a UF (ex.: SP)."
            f.recipientPhone.isNotBlank() && Masks.phoneDigits(f.recipientPhone).length !in 10..11 -> "Celular de quem recebe inválido. Use DDD + número."
            else -> null
        }
        if (missing != null) {
            _error.value = missing
            return
        }
        viewModelScope.launch {
            _busy.value = "Salvando…"
            val number = if (f.noNumber) "S/N" else f.number.trim()
            // Com número digitado e pino ainda não conferido, busca o ponto exato da casa.
            val point = if (pinAdjusted && _pin.value != null) {
                _pin.value
            } else {
                location.locate(AddressRepository.geocodeQuery(AddressDraft(street = f.street, number = number.takeIf { !f.noNumber }.orEmpty(), district = f.district, city = f.city, state = f.state)))
                    ?: _pin.value
            }
            if (point == null) {
                _busy.value = null
                _error.value = "Não achamos esse endereço no mapa. Toque em \"Ajustar no mapa\" e arraste até o local."
                return@launch
            }
            addresses.save(
                Address(
                    id = "",
                    remoteId = null,
                    street = f.street,
                    number = number,
                    complement = f.complement,
                    district = f.district,
                    city = f.city,
                    state = f.state,
                    cep = f.cep,
                    lat = point.lat,
                    lng = point.lng,
                    reference = f.reference,
                    placeType = f.placeType,
                    recipientName = f.recipientName,
                    recipientPhone = f.recipientPhone,
                ),
            )
            _busy.value = null
            _saved.tryEmit(Unit)
        }
    }

    /** Preenche com o que o CEP ou o GPS achou (sem disparar outra busca de CEP). */
    private fun apply(d: AddressDraft) {
        val f = _fields.value
        val filled = f.copy(
            cep = d.cep.takeIf { it.isNotBlank() }?.let(Masks::cep) ?: f.cep,
            street = d.street.ifBlank { f.street },
            number = d.number.ifBlank { f.number },
            district = d.district.ifBlank { f.district },
            city = d.city.ifBlank { f.city },
            state = d.state.ifBlank { f.state },
        )
        _fields.value = filled
        persist(filled)
        if (d.lat != null && d.lng != null) {
            _pin.value = GeoPoint(d.lat, d.lng)
            saved[KEY_LAT] = d.lat
            saved[KEY_LNG] = d.lng
        }
    }

    private fun go(next: AddressStep) {
        _error.value = null
        saved[KEY_STEP] = next
    }

    private fun persist(f: AddressFields) {
        saved[KEY_FIELDS] = arrayListOf(
            f.cep, f.street, f.number, f.noNumber.toString(), f.complement, f.district, f.city, f.state,
            f.reference, f.placeType.id, f.recipientName, f.recipientPhone,
        )
    }

    private fun restoreFields(): AddressFields {
        val v = saved.get<ArrayList<String>>(KEY_FIELDS) ?: return AddressFields()
        if (v.size < 12) return AddressFields()
        return AddressFields(v[0], v[1], v[2], v[3].toBoolean(), v[4], v[5], v[6], v[7], v[8], PlaceType.fromId(v[9]), v[10], v[11])
    }

    private fun restorePin(): GeoPoint? {
        val lat = saved.get<Double>(KEY_LAT) ?: return null
        val lng = saved.get<Double>(KEY_LNG) ?: return null
        return GeoPoint(lat, lng)
    }

    private companion object {
        const val KEY_STEP = "etapa"
        const val KEY_FIELDS = "campos"
        const val KEY_LAT = "lat"
        const val KEY_LNG = "lng"
        const val KEY_PIN_ADJUSTED = "pino_ajustado"
    }
}
