package com.zereboco.app.core

import com.zereboco.app.core.data.CatalogRepository
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SearchTest {
    @Test fun localPatternFoldsAndJoinsTerms() {
        assertEquals("%fita%isolante%", CatalogRepository.localPattern("  Fita   Isolante "))
        assertEquals("%lampada%", CatalogRepository.localPattern("LÂMPADA"))
        assertEquals("%100%", CatalogRepository.localPattern("100%"))
        assertNull(CatalogRepository.localPattern("   "))
    }
}
