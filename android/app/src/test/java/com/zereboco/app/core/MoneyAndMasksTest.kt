package com.zereboco.app.core

import com.zereboco.app.core.model.GeoPoint
import com.zereboco.app.core.util.Masks
import com.zereboco.app.core.util.fold
import com.zereboco.app.core.util.formatDistance
import com.zereboco.app.core.util.formatMoney
import com.zereboco.app.core.util.moneyParts
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MoneyAndMasksTest {
    @Test fun money() {
        assertEquals("R$\u00A00,00", formatMoney(0))
        assertEquals("R$\u00A00,05", formatMoney(5))
        assertEquals("R$\u00A018,90", formatMoney(1890))
        assertEquals("R$\u00A01.234,56", formatMoney(123456))
        assertEquals("R$\u00A01.000.000,00", formatMoney(100000000))
        assertEquals("-R$\u00A02,50", formatMoney(-250))
    }

    @Test fun moneyPartsSplitsCents() {
        val p = moneyParts(123456)
        assertEquals("R$", p.currency)
        assertEquals("1.234", p.main)
        assertEquals(",56", p.decimals)
    }

    @Test fun distance() {
        assertEquals("850 m", formatDistance(0.85))
        assertEquals("Bem perto", formatDistance(0.0))
        assertEquals("150 m", formatDistance(0.16))
        assertEquals("1,2 km", formatDistance(1.23))
    }

    @Test fun phoneMask() {
        assertEquals("", Masks.phone(""))
        assertEquals("(1", Masks.phone("1"))
        assertEquals("(11) 9", Masks.phone("119"))
        assertEquals("(11) 3456-7890", Masks.phone("1134567890"))
        assertEquals("(11) 98765-4321", Masks.phone("11987654321"))
        assertEquals("(11) 98765-4321", Masks.phone("+55 11 98765-4321"))
        assertEquals("(11) 98765-4321", Masks.phone("1198765432199"))
    }

    @Test fun otherMasks() {
        assertEquals("01310-100", Masks.cep("01310100"))
        assertEquals("0131", Masks.cep("0131"))
        assertEquals("R$\u00A012,34", Masks.money("1234"))
        assertEquals("", Masks.money("000"))
        assertEquals("SP", Masks.uf("s p 1"))
        assertEquals("123456", Masks.digits("12a34b5678", 6))
        assertEquals("ana@x.com", Masks.emailOrPhone("ana@x.com"))
        assertEquals("(21) 99999-0000", Masks.emailOrPhone("21999990000"))
        assertEquals(1234, Masks.centsFromMoney("R$ 12,34"))
        assertNull(Masks.centsFromMoney(""))
    }

    @Test fun foldRemovesAccents() {
        assertEquals("eletrica iluminacao", "Elétrica ILUMINAÇÃO".fold())
    }

    @Test fun geoPointCacheKeyIsStable() {
        assertEquals("-23.551,-46.633", GeoPoint(-23.5512, -46.6331).cacheKey)
        assertEquals(GeoPoint(-23.5512, -46.6331).cacheKey, GeoPoint(-23.5508, -46.6329).cacheKey)
    }
}
