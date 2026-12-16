package com.zereboco.app.ui.cart

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.runtime.Composable
import com.zereboco.app.designsystem.icon.ZeIcons
import com.zereboco.app.ui.common.EmptyTab

/** Carrinho por loja: chega no lote 3. Por enquanto, o estado vazio definitivo. */
@Composable
fun CartScreen(contentPadding: PaddingValues, onBrowse: () -> Unit) {
    EmptyTab(
        title = "Carrinho",
        icon = ZeIcons.Cart,
        heading = "Seu carrinho está vazio",
        message = "Escolha uma loja perto de você e adicione o que falta para a sua obra.",
        contentPadding = contentPadding,
        actionLabel = "Ver lojas",
        onAction = onBrowse,
    )
}
