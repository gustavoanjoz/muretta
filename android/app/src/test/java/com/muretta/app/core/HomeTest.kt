package com.muretta.app.core

import com.muretta.app.core.data.CatalogRepository
import com.muretta.app.core.model.IssueKind
import com.muretta.app.core.model.OrderStatus
import com.muretta.app.core.model.Store
import com.muretta.app.core.data.toModel
import com.muretta.app.core.network.IssueDto
import com.muretta.app.core.network.OrderDetailDto
import com.muretta.app.core.util.formatMoney
import com.muretta.app.ui.home.HomeProject
import com.muretta.app.ui.home.homeBanners
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class HomeTest {
    private val categories = CatalogRepository.DefaultCategories
    private fun store(free: Int?) = Store(
        "s1", "Loja", null, null, null, deliversHere = true, isOpen = true, etaMinutes = 35,
        deliveryFeeCents = 790, minOrderCents = 0, freeDeliveryOverCents = free, brandColor = null,
    )

    @Test
    fun bannersMostramPrazoFreteECategoria() {
        val banners = homeBanners(store(free = 9900), categories, now = 0)
        assertEquals(listOf("prazo", "frete", "categoria"), banners.map { it.id })
        assertEquals("35 min", banners[0].title)
        assertEquals("Acima de ${formatMoney(9900)}", banners[1].title)
        assertEquals("tintas", banners[2].category?.id)
        assertEquals("Entrega ${formatMoney(790)}", homeBanners(store(free = null), categories, 0)[1].title)
    }

    @Test
    fun semLojaCarregadaNaoInventaPrazo() {
        assertEquals(listOf("geral", "categoria"), homeBanners(null, categories, 0).map { it.id })
    }

    @Test
    fun todoProjetoLevaAUmaCategoriaQueExiste() {
        val ids = categories.map { it.id }.toSet()
        assertTrue(HomeProject.All.all { it.categoryId in ids })
    }

    @Test
    fun problemaSoPodeSerReportadoDepoisDeSairParaEntrega() {
        fun order(status: OrderStatus) = OrderDetailDto(id = "p1", status = status.id, issues = listOf(IssueDto("late"), IssueDto("tipo-novo"))).toModel()
        assertFalse(order(OrderStatus.Preparing).canReport)
        assertTrue(order(OrderStatus.OutForDelivery).canReport)
        assertTrue(order(OrderStatus.Delivered).canReport)
        assertFalse(order(OrderStatus.Canceled).canReport)
        assertEquals(listOf(IssueKind.Late, IssueKind.Other), order(OrderStatus.Delivered).issues)
    }
}
