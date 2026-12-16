package com.zereboco.app.core

import com.zereboco.app.core.data.AddressRepository
import com.zereboco.app.core.location.LocationService
import com.zereboco.app.core.model.Address
import com.zereboco.app.core.model.AddressDraft
import com.zereboco.app.core.model.PlaceType
import com.zereboco.app.core.network.AddressesResponse
import com.zereboco.app.core.network.ViaCepResponse
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class AddressTest {
    private val json = Json { ignoreUnknownKeys = true; explicitNulls = false; coerceInputValues = true }

    private fun address(complement: String? = null) = Address(
        id = "a", remoteId = null, street = "Avenida Paulista", number = "1000", complement = complement,
        district = "Bela Vista", city = "São Paulo", state = "SP", cep = "01310100", lat = -23.56, lng = -46.65,
        reference = null, placeType = PlaceType.Casa, recipientName = null, recipientPhone = null,
    )

    @Test fun linesForHomeAndList() {
        assertEquals("Avenida Paulista, 1000", address().shortLine)
        assertEquals("Bela Vista, São Paulo - SP", address().detailLine)
        assertEquals("Apto 3 · Bela Vista, São Paulo - SP", address("Apto 3").detailLine)
    }

    @Test fun geocodeQuerySkipsEmptyParts() {
        assertEquals(
            "Rua A, 10, Centro, Campinas, SP, Brasil",
            AddressRepository.geocodeQuery(AddressDraft(street = "Rua A", number = "10", district = "Centro", city = "Campinas", state = "SP")),
        )
        assertEquals("Campinas, SP, Brasil", AddressRepository.geocodeQuery(AddressDraft(city = "Campinas", state = "SP")))
    }

    @Test fun stateCodes() {
        assertEquals("SP", LocationService.stateCode("São Paulo"))
        assertEquals("SP", LocationService.stateCode("State of São Paulo"))
        assertEquals("RJ", LocationService.stateCode("rj"))
        assertEquals("MS", LocationService.stateCode("Mato Grosso do Sul"))
    }

    @Test fun placeTypeFallsBackToCasa() {
        assertEquals(PlaceType.Obra, PlaceType.fromId("obra"))
        assertEquals(PlaceType.Casa, PlaceType.fromId("castelo"))
        assertEquals(PlaceType.Casa, PlaceType.fromId(null))
    }

    @Test fun parsesViaCep() {
        val ok = json.decodeFromString<ViaCepResponse>(
            """{"cep":"01310-100","logradouro":"Avenida Paulista","bairro":"Bela Vista","localidade":"São Paulo","uf":"SP","ibge":"3550308"}""",
        )
        assertEquals("Avenida Paulista", ok.logradouro)
        assertNull(ok.erro)
        assertEquals(true, json.decodeFromString<ViaCepResponse>("""{"erro":"true"}""").erro)
        assertEquals(true, json.decodeFromString<ViaCepResponse>("""{"erro":true}""").erro)
    }

    @Test fun parsesServerAddresses() {
        val r = json.decodeFromString<AddressesResponse>(
            """{"addresses":[{"id":"a_1","user_id":"u","label":"Casa","street":"Rua B","number":"5","complement":null,"district":"X","city":"Y","state":"SP","cep":"01001000","lat":-23.5,"lng":-46.6,"place_type":"obra","created_at":1}]}""",
        )
        assertEquals("a_1", r.addresses.single().id)
        assertEquals("obra", r.addresses.single().placeType)
    }
}
