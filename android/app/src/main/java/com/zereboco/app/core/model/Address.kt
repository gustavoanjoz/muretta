package com.zereboco.app.core.model

import androidx.compose.runtime.Immutable

/** Tipo do lugar (o entregador sabe o que esperar: portaria, obra sem número, balcão). */
enum class PlaceType(val id: String, val title: String) {
    Casa("casa", "Casa"),
    Obra("obra", "Obra"),
    Loja("loja", "Comércio"),
    Outro("outro", "Outro"),
    ;

    companion object {
        fun fromId(id: String?): PlaceType = entries.firstOrNull { it.id == id } ?: Casa
    }
}

/** Endereço de entrega, guardado no aparelho e (com conta) também no servidor. */
@Immutable
data class Address(
    val id: String,
    val remoteId: String?,
    val street: String,
    val number: String,
    val complement: String?,
    val district: String,
    val city: String,
    val state: String,
    val cep: String,
    val lat: Double,
    val lng: Double,
    val reference: String?,
    val placeType: PlaceType,
    val recipientName: String?,
    val recipientPhone: String?,
) {
    val point: GeoPoint get() = GeoPoint(lat, lng)

    /** "Rua das Flores, 120" (topo da Início, lista). */
    val shortLine: String get() = listOf(street, number).filter { it.isNotBlank() }.joinToString(", ")

    /** "Apto 3 · Vila Mariana, São Paulo - SP". */
    val detailLine: String
        get() = listOfNotNull(
            complement?.takeIf { it.isNotBlank() },
            listOf(district, listOf(city, state).filter { it.isNotBlank() }.joinToString(" - ")).filter { it.isNotBlank() }.joinToString(", "),
        ).joinToString(" · ")
}

/** Resultado de CEP/localização antes de a pessoa completar número e detalhes. */
@Immutable
data class AddressDraft(
    val street: String = "",
    val number: String = "",
    val complement: String = "",
    val district: String = "",
    val city: String = "",
    val state: String = "",
    val cep: String = "",
    val lat: Double? = null,
    val lng: Double? = null,
)
