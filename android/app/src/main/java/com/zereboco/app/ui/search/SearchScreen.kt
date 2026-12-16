package com.zereboco.app.ui.search

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.runtime.Composable
import com.zereboco.app.designsystem.icon.ZeIcons
import com.zereboco.app.ui.common.EmptyTab

/** Busca estilo Spotify (servidor com sinônimos + cache): chega no lote 3. */
@Composable
fun SearchScreen(contentPadding: PaddingValues, onBrowse: () -> Unit) {
    EmptyTab(
        title = "Busca",
        icon = ZeIcons.Search,
        heading = "Busca chegando",
        message = "No próximo lote você vai poder buscar por nome, marca ou do jeito que fala no balcão (\"veda rosca\", \"fio 2,5\").",
        contentPadding = contentPadding,
        actionLabel = "Ver categorias",
        onAction = onBrowse,
    )
}
