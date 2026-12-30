package com.muretta.app.core

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.Color
import com.muretta.app.core.data.CatalogRepository
import com.muretta.app.designsystem.component.storeColor
import com.muretta.app.designsystem.component.storeInitials
import com.muretta.app.designsystem.theme.DarkColors
import com.muretta.app.designsystem.theme.DarkZeColors
import com.muretta.app.designsystem.theme.LightColors
import com.muretta.app.designsystem.theme.LightZeColors
import com.muretta.app.designsystem.theme.MurettaColors
import com.muretta.app.designsystem.theme.contrastRatio
import com.muretta.app.designsystem.theme.highContrast
import com.muretta.app.ui.search.browseColor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Contraste da paleta (WCAG AA): texto 4,5:1, ícone e contorno com significado 3:1. */
class PaletteTest {
    private class Look(val name: String, val scheme: ColorScheme, val colors: MurettaColors)

    private val looks = listOf(
        Look("claro", LightColors, LightZeColors),
        Look("escuro", DarkColors, DarkZeColors),
        Look("claro, contraste alto", LightColors.highContrast(false), LightZeColors.highContrast(false)),
        Look("escuro, contraste alto", DarkColors.highContrast(true), DarkZeColors.highContrast(true)),
    )

    private fun check(what: String, front: Color, back: Color, min: Float) {
        val ratio = contrastRatio(front, back)
        assertTrue("$what: $ratio (mínimo $min)", ratio >= min)
    }

    @Test
    fun textosTemContrasteEmTodosOsTemas() = looks.forEach { l ->
        val s = l.scheme
        val c = l.colors
        listOf(s.surface, s.surfaceContainerLow, s.surfaceContainer, s.surfaceContainerHigh, s.surfaceContainerHighest).forEach { back ->
            check("${l.name}: texto", s.onSurface, back, 4.5f)
            check("${l.name}: texto secundário", s.onSurfaceVariant, back, 4.5f)
            check("${l.name}: texto da marca", c.brandText, back, 4.5f)
            check("${l.name}: sucesso", c.successText, back, 4.5f)
            check("${l.name}: erro", c.dangerText, back, 4.5f)
            check("${l.name}: seleção", c.brand, back, 3f)
        }
        check("${l.name}: botão principal", c.onBrandButton, c.brandButton, 4.5f)
        check("${l.name}: branco no topo", c.onBrand, c.brandFill, 4.5f)
        check("${l.name}: amarelo no topo", c.brandYellow, c.brandFill, 3f)
        check("${l.name}: número na aba", s.onPrimary, s.primary, 4.5f)
        check("${l.name}: aba escolhida", s.onSecondaryContainer, s.secondaryContainer, 4.5f)
        check("${l.name}: ação do aviso", s.inversePrimary, s.inverseSurface, 4.5f)
        check("${l.name}: selo verde", c.onSuccessContainer, c.successContainer, 4.5f)
    }

    @Test
    fun nomeBrancoLegivelNosCartoesDeCategoria() {
        val ids = CatalogRepository.DefaultCategories.map { it.id } + listOf("nova-a", "nova-b", "nova-c", "nova-d")
        ids.forEach { check(it, Color.White, browseColor(it), 4.5f) }
    }

    @Test
    fun lojaSemCorGanhaSempreAMesmaCorENuncaCinza() {
        assertEquals(storeColor("Depósito Silva", null), storeColor("Depósito Silva", "cor-invalida"))
        assertEquals(Color(0xFF123456), storeColor("Depósito Silva", "#123456"))
        listOf("Casa do Construtor", "Depósito Silva", "Zé Tintas", "").forEach { check(it, Color.White, storeColor(it, null), 4.5f) }
    }

    @Test
    fun iniciaisPulamPreposicoes() {
        assertEquals("CC", storeInitials("Casa do Construtor"))
        assertEquals("DS", storeInitials("Depósito Silva & Filhos"))
        assertEquals("O", storeInitials("okinalar"))
    }
}
