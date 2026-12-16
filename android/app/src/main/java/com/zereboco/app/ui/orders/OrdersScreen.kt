package com.zereboco.app.ui.orders

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.runtime.Composable
import com.zereboco.app.designsystem.icon.ZeIcons
import com.zereboco.app.ui.common.EmptyTab

/** Pedidos (lista, acompanhamento ao vivo): chegam no lote 4. */
@Composable
fun OrdersScreen(contentPadding: PaddingValues, onBrowse: () -> Unit) {
    EmptyTab(
        title = "Pedidos",
        icon = ZeIcons.Orders,
        heading = "Nenhum pedido ainda",
        message = "Quando você pedir, acompanha aqui cada etapa até a entrega.",
        contentPadding = contentPadding,
        actionLabel = "Começar a comprar",
        onAction = onBrowse,
    )
}
