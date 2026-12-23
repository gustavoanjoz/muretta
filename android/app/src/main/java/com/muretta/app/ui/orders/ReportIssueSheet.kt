package com.muretta.app.ui.orders

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.muretta.app.core.model.IssueKind
import com.muretta.app.core.model.OrderDetail
import com.muretta.app.designsystem.component.FormError
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.theme.Spacing

private const val MaxText = 1000

/** "Reportar problema": o que aconteceu, qual item (quando faz sentido) e um texto opcional. */
@Composable
internal fun ReportIssueSheet(
    order: OrderDetail,
    busy: Boolean,
    error: String?,
    onClose: () -> Unit,
    onSend: (kind: IssueKind, productId: String?, text: String) -> Unit,
) {
    var kind by rememberSaveable { mutableStateOf(IssueKind.MissingItem) }
    var productId by rememberSaveable { mutableStateOf<String?>(null) }
    var text by rememberSaveable { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onClose, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        Column(
            Modifier
                .verticalScroll(rememberScrollState())
                .imePadding()
                .navigationBarsPadding()
                .padding(horizontal = Spacing.md)
                .padding(bottom = Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.md),
        ) {
            Text("O que aconteceu?", style = MaterialTheme.typography.titleLarge, modifier = Modifier.semantics { heading() })
            Column(Modifier.selectableGroup()) {
                IssueKind.entries.forEach { option -> Option(option.title, selected = kind == option) { kind = option } }
            }
            if (kind.aboutItem) {
                Text("Qual item?", style = MaterialTheme.typography.titleMedium, modifier = Modifier.semantics { heading() })
                Column(Modifier.selectableGroup()) {
                    Option("Não sei, ou mais de um", selected = productId == null) { productId = null }
                    order.items.forEach { item -> Option(item.name, selected = productId == item.productId) { productId = item.productId } }
                }
            }
            OutlinedTextField(
                value = text,
                onValueChange = { text = it.take(MaxText) },
                label = { Text("Conte o que houve (opcional)") },
                minLines = 3,
                maxLines = 6,
                shape = MaterialTheme.shapes.medium,
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                modifier = Modifier.fillMaxWidth(),
            )
            FormError(error)
            PrimaryButton(
                "Enviar para a loja",
                onClick = { onSend(kind, productId.takeIf { kind.aboutItem }, text) },
                loading = busy,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun Option(title: String, selected: Boolean, onSelect: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .selectable(selected = selected, onClick = onSelect, role = Role.RadioButton),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        RadioButton(selected = selected, onClick = null)
        Text(title, style = MaterialTheme.typography.bodyLarge)
    }
}
