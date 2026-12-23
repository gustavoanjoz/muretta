package com.muretta.app.ui.auth

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.muretta.app.designsystem.component.BottomAnchoredColumn
import com.muretta.app.designsystem.component.FormError
import com.muretta.app.designsystem.component.FormHeader
import com.muretta.app.designsystem.component.MurettaTextButton

/**
 * Moldura das telas de entrar e cadastro: "Fechar" na primeira etapa, "Voltar" nas outras
 * (o voltar do sistema faz o mesmo), pergunta e campos encostados embaixo.
 */
@Composable
fun AuthScaffold(
    title: String,
    subtitle: String?,
    error: String?,
    firstStep: Boolean,
    onBack: () -> Unit,
    barTitle: String = "",
    content: @Composable ColumnScope.() -> Unit,
) {
    BackHandler(onBack = onBack)
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(barTitle, style = MaterialTheme.typography.titleMedium) },
                navigationIcon = { MurettaTextButton(if (firstStep) "Fechar" else "Voltar", onClick = onBack) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface),
            )
        },
    ) { padding ->
        BottomAnchoredColumn(Modifier.padding(padding)) {
            FormHeader(title, subtitle)
            FormError(error)
            content()
        }
    }
}
