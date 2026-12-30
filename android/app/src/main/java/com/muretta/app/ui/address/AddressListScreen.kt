package com.muretta.app.ui.address

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.selectable
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.model.Address
import com.muretta.app.designsystem.component.Badge
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.common.MurettaTopBar

/** Endereços: escolher onde entregar, adicionar e apagar. Funciona sem internet e sem conta. */
@Composable
fun AddressListScreen(
    onBack: () -> Unit,
    onAdd: () -> Unit,
    viewModel: AddressListViewModel = hiltViewModel(),
) {
    val addresses by viewModel.addresses.collectAsStateWithLifecycle()
    val selectedId by viewModel.selectedId.collectAsStateWithLifecycle()
    var toDelete by remember { mutableStateOf<Address?>(null) }

    toDelete?.let { address ->
        AlertDialog(
            onDismissRequest = { toDelete = null },
            title = { Text("Apagar endereço?") },
            text = { Text(address.shortLine) },
            confirmButton = {
                TextButton(
                    onClick = { viewModel.delete(address); toDelete = null },
                    colors = ButtonDefaults.textButtonColors(contentColor = MurettaTheme.colors.dangerText),
                ) { Text("Apagar") }
            },
            dismissButton = { MurettaTextButton("Cancelar", onClick = { toDelete = null }) },
        )
    }

    Scaffold(
        topBar = { MurettaTopBar("Endereços", onBack = onBack) },
        bottomBar = {
            if (!addresses.isNullOrEmpty()) {
                Surface(color = MaterialTheme.colorScheme.surface) {
                    PrimaryButton(
                        "Adicionar endereço",
                        onClick = onAdd,
                        modifier = Modifier.fillMaxWidth().navigationBarsPadding().padding(Spacing.md),
                    )
                }
            }
        },
    ) { padding ->
        val list = addresses
        when {
            list == null -> Box(Modifier.padding(padding).fillMaxSize())
            list.isEmpty() -> Box(Modifier.padding(padding).fillMaxSize(), contentAlignment = Alignment.Center) {
                StatusMessage(
                    icon = MurettaIcons.MapPin,
                    title = "Onde vamos entregar?",
                    message = "Informe seu endereço para ver as lojas que atendem você e o valor certo da entrega.",
                    actionLabel = "Adicionar endereço",
                    onAction = onAdd,
                )
            }
            else -> LazyColumn(
                Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(Spacing.md),
                verticalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                items(list, key = { it.id }) { address ->
                    AddressRow(
                        address = address,
                        selected = address.id == selectedId,
                        onSelect = {
                            viewModel.select(address)
                            onBack()
                        },
                        onDelete = { toDelete = address },
                    )
                }
            }
        }
    }
}

@Composable
private fun AddressRow(address: Address, selected: Boolean, onSelect: () -> Unit, onDelete: () -> Unit) {
    Surface(
        shape = CardShape,
        color = MaterialTheme.colorScheme.surfaceContainer,
        border = if (selected) BorderStroke(1.5.dp, MurettaTheme.colors.brand) else null,
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .heightIn(min = 72.dp)
                .selectable(selected = selected, onClick = onSelect, role = Role.RadioButton)
                .padding(start = Spacing.sm, top = Spacing.sm, bottom = Spacing.sm),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            RadioButton(selected = selected, onClick = null, colors = RadioButtonDefaults.colors(selectedColor = MurettaTheme.colors.brand))
            Column(Modifier.weight(1f).padding(start = Spacing.sm), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                    Text(
                        address.shortLine,
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 3,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false),
                    )
                    Badge(address.placeType.title, MaterialTheme.colorScheme.surfaceContainerHighest, MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text(
                    address.detailLine,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 4,
                    overflow = TextOverflow.Ellipsis,
                )
                address.reference?.let {
                    Text("Ref.: $it", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 3, overflow = TextOverflow.Ellipsis)
                }
            }
            IconButton(onClick = onDelete) {
                MurettaIcon(MurettaIcons.Trash, contentDescription = "Apagar ${address.shortLine}", tint = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}
