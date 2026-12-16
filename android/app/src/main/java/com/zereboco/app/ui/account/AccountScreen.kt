package com.zereboco.app.ui.account

import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.zereboco.app.BuildConfig
import com.zereboco.app.core.data.Appearance
import com.zereboco.app.core.network.Server
import com.zereboco.app.designsystem.icon.ZeIcon
import com.zereboco.app.designsystem.icon.ZeIcons
import com.zereboco.app.designsystem.theme.Spacing
import com.zereboco.app.designsystem.theme.ZeTheme
import com.zereboco.app.ui.common.ZeTopBar
import java.util.Locale

/**
 * Conta (por enquanto sem login, que chega no lote 5): aparência, servidor, espaço usado
 * no aparelho e versão.
 */
@Composable
fun AccountScreen(onBack: () -> Unit, viewModel: AccountViewModel = hiltViewModel()) {
    val appearance by viewModel.appearance.collectAsStateWithLifecycle()
    val server by viewModel.server.collectAsStateWithLifecycle()
    val cacheBytes by viewModel.cacheBytes.collectAsStateWithLifecycle()
    val clearing by viewModel.clearing.collectAsStateWithLifecycle()

    Scaffold(topBar = { ZeTopBar("Conta", onBack = onBack) }) { padding ->
        Column(
            Modifier
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = Spacing.md)
                .navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(Spacing.lg),
        ) {
            Section("Aparência") {
                Appearance.entries.forEach { option ->
                    RadioRow(
                        title = option.title,
                        subtitle = if (option == Appearance.System) "Segue o modo escuro do celular" else null,
                        icon = when (option) {
                            Appearance.System -> ZeIcons.Auto
                            Appearance.Light -> ZeIcons.Sun
                            Appearance.Dark -> ZeIcons.Moon
                        },
                        selected = appearance == option,
                        onSelect = { viewModel.setAppearance(option) },
                    )
                }
            }
            Section("Servidor") {
                Server.entries.forEach { option ->
                    RadioRow(
                        title = option.title,
                        subtitle = option.url.removeSuffix("/"),
                        icon = ZeIcons.Gear,
                        selected = server == option,
                        onSelect = { viewModel.setServer(option) },
                    )
                }
            }
            Section("Dados salvos no aparelho") {
                Row(
                    Modifier.fillMaxWidth().padding(Spacing.md),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.md),
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Lojas, produtos e fotos", style = MaterialTheme.typography.bodyLarge)
                        Text(
                            cacheBytes?.let { "${formatBytes(it)} · abrem mesmo sem internet" } ?: "Calculando…",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    OutlinedButton(
                        onClick = viewModel::clearCache,
                        enabled = !clearing,
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = ZeTheme.colors.brandText),
                    ) {
                        Text(if (clearing) "Limpando…" else "Limpar")
                    }
                }
            }
            Section("Sobre") {
                Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                    ZeIcon(ZeIcons.Info, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    Column(Modifier.padding(start = Spacing.md)) {
                        Text("Zé Reboco para Android", style = MaterialTheme.typography.bodyLarge)
                        Text(
                            "Versão ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE}) · versão de teste",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun Section(title: String, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        Text(
            title,
            style = MaterialTheme.typography.titleSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(start = Spacing.xs, top = Spacing.sm).semantics { heading() },
        )
        Surface(shape = MaterialTheme.shapes.medium, color = MaterialTheme.colorScheme.surfaceContainer) {
            Column(Modifier.selectableGroup()) { content() }
        }
    }
}

@Composable
private fun RadioRow(title: String, subtitle: String?, @DrawableRes icon: Int, selected: Boolean, onSelect: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .selectable(selected = selected, onClick = onSelect, role = Role.RadioButton)
            .padding(horizontal = Spacing.md, vertical = Spacing.sm),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        ZeIcon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        RadioButton(
            selected = selected,
            onClick = null,
            colors = RadioButtonDefaults.colors(selectedColor = ZeTheme.colors.brand),
        )
    }
}

private fun formatBytes(bytes: Long): String = when {
    bytes < 1024 * 1024 -> "${bytes / 1024} KB"
    else -> String.format(Locale.ROOT, "%.1f MB", bytes / (1024.0 * 1024.0)).replace('.', ',')
}
