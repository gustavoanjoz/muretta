package com.muretta.app.ui.orders

import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.model.OrderDetail
import com.muretta.app.core.model.OrderStatus
import com.muretta.app.core.util.Time
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.ErrorMessage
import com.muretta.app.designsystem.component.FormError
import com.muretta.app.designsystem.component.SkeletonBox
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.common.MurettaTopBar

@Composable
fun OrderDetailScreen(onBack: () -> Unit, viewModel: OrderDetailViewModel = hiltViewModel()) {
    val order by viewModel.order.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()
    val busy by viewModel.busy.collectAsStateWithLifecycle()
    val message by viewModel.message.collectAsStateWithLifecycle()
    var confirmCancel by rememberSaveable { mutableStateOf(false) }
    var reporting by rememberSaveable { mutableStateOf(false) }

    order?.let { o ->
        if (reporting) {
            ReportIssueSheet(
                order = o,
                busy = busy,
                error = message,
                onClose = { reporting = false },
                onSend = { kind, productId, text -> viewModel.report(kind, productId, text) { reporting = false } },
            )
        }
    }

    if (confirmCancel) {
        AlertDialog(
            onDismissRequest = { confirmCancel = false },
            title = { Text("Cancelar pedido?") },
            text = { Text("Dá para cancelar enquanto a loja não aceitou.") },
            confirmButton = {
                TextButton(
                    onClick = { confirmCancel = false; viewModel.cancel() },
                    colors = ButtonDefaults.textButtonColors(contentColor = MurettaTheme.colors.dangerText),
                ) { Text("Cancelar pedido") }
            },
            dismissButton = { MurettaTextButton("Voltar", onClick = { confirmCancel = false }) },
        )
    }

    Scaffold(topBar = { MurettaTopBar("Pedido", onBack = onBack) }) { padding ->
        val o = order
        when {
            o == null && error != null -> Box(Modifier.padding(padding).fillMaxSize(), contentAlignment = Alignment.Center) {
                ErrorMessage(error!!, onRetry = viewModel::refresh)
            }
            o == null -> Column(Modifier.padding(padding).padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
                SkeletonBox(Modifier.fillMaxWidth().height(120.dp), CardShape)
                SkeletonBox(Modifier.fillMaxWidth().height(200.dp), CardShape)
            }
            else -> Column(
                Modifier
                    .padding(padding)
                    .verticalScroll(rememberScrollState())
                    .navigationBarsPadding()
                    .padding(Spacing.md),
                verticalArrangement = Arrangement.spacedBy(Spacing.md),
            ) {
                if (!reporting) FormError(message)
                StatusCard(o, stale = error?.isConnectivity == true)
                if (o.canReview && !viewModel.asStore) ReviewCard(enabled = !busy, onRate = viewModel::review)
                o.rating?.let { Text("Sua avaliação: ${"★".repeat(it)}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                if (o.canReport && !viewModel.asStore) {
                    OutlinedButton(onClick = { viewModel.clearMessage(); reporting = true }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                        MurettaIcon(MurettaIcons.Warning, contentDescription = null, size = 20.dp)
                        Text("Reportar problema", modifier = Modifier.padding(start = Spacing.sm))
                    }
                    if (o.issues.isNotEmpty()) {
                        Text(
                            "Reportado: ${o.issues.distinct().joinToString(", ") { it.title.lowercase() }}. A loja vai analisar.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                ItemsCard(o)
                InfoCard(o)
                if (o.canCancel && !viewModel.asStore) {
                    OutlinedButton(
                        onClick = { confirmCancel = true },
                        enabled = !busy,
                        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = MurettaTheme.colors.dangerText),
                    ) { Text(if (busy) "Cancelando…" else "Cancelar pedido") }
                }
            }
        }
    }
}

@Composable
private fun StatusCard(o: OrderDetail, stale: Boolean) {
    Card {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            Text(o.storeName, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(o.status.title, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
            val promised = o.promisedAtMillis
            when {
                o.status == OrderStatus.Delivered && o.deliveredAtMillis != null -> Text(
                    "Entregue às ${Time.clock(o.deliveredAtMillis)}" + if (o.onTime == true) " · no prazo" else "",
                    style = MaterialTheme.typography.bodyLarge,
                    color = MurettaTheme.colors.successText,
                )
                o.status.isActive && promised != null -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    MurettaIcon(MurettaIcons.Clock, contentDescription = null, size = 18.dp, tint = MurettaTheme.colors.success)
                    Text("Chega até ${Time.clock(promised)}", style = MaterialTheme.typography.titleMedium, color = MurettaTheme.colors.successText)
                }
                o.status == OrderStatus.Rejected -> Text("A loja não pôde atender. Nada foi cobrado.", style = MaterialTheme.typography.bodyMedium)
                o.status == OrderStatus.Canceled -> Text("Pedido cancelado. Nada foi cobrado.", style = MaterialTheme.typography.bodyMedium)
            }
            if (o.status.isActive) {
                Timeline(o.status)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    Box(Modifier.size(8.dp).background(if (stale) MaterialTheme.colorScheme.outline else MurettaTheme.colors.success, CircleShape))
                    Text(
                        if (stale) "Sem internet: mostrando o último status salvo." else "Atualiza sozinho a cada mudança.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

/** Linha do tempo: enviado → aceito → separando → a caminho → entregue. */
@Composable
private fun Timeline(current: OrderStatus) {
    Column(verticalArrangement = Arrangement.spacedBy(0.dp)) {
        OrderStatus.Flow.forEachIndexed { i, step ->
            // Verde = etapa concluída; roxo = a atual; cinza = o que falta (como no iOS).
            val done = step.step < current.step || current == OrderStatus.Delivered
            val now = step == current && !done
            val tone = when {
                done -> MurettaTheme.colors.successText
                now -> MurettaTheme.colors.brandText
                else -> MaterialTheme.colorScheme.outline
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.widthIn(min = 24.dp)) {
                    MurettaIcon(
                        if (done) MurettaIcons.CheckFill else if (now) stepIcon(step) else MurettaIcons.Clock,
                        contentDescription = null,
                        size = 20.dp,
                        tint = tone,
                    )
                    if (i < OrderStatus.Flow.lastIndex) {
                        Box(Modifier.width(2.dp).height(14.dp).background(if (done) tone else MaterialTheme.colorScheme.outlineVariant))
                    }
                }
                Text(
                    step.title,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = if (now) FontWeight.Bold else null,
                    color = if (done || now) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(start = Spacing.sm, bottom = if (i < OrderStatus.Flow.lastIndex) 14.dp else 0.dp),
                )
            }
        }
    }
}

private fun stepIcon(step: OrderStatus): Int = when (step) {
    OrderStatus.Accepted -> MurettaIcons.StoreFill
    OrderStatus.Preparing -> MurettaIcons.PackageFill
    OrderStatus.OutForDelivery -> MurettaIcons.Motorcycle
    else -> MurettaIcons.CountdownFill
}

@Composable
private fun ReviewCard(enabled: Boolean, onRate: (Int) -> Unit) {
    Card {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            Text("Como foi a entrega?", style = MaterialTheme.typography.titleMedium)
            Row {
                (1..5).forEach { n ->
                    IconButton(onClick = { onRate(n) }, enabled = enabled) {
                        MurettaIcon(MurettaIcons.Star, contentDescription = "$n ${if (n == 1) "estrela" else "estrelas"}", size = 32.dp, tint = MurettaTheme.colors.brand)
                    }
                }
            }
        }
    }
}

@Composable
private fun ItemsCard(o: OrderDetail) {
    Card {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            Text("Itens", style = MaterialTheme.typography.titleMedium)
            o.items.forEach { item ->
                Row {
                    Text("${item.qty}×", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.widthIn(min = 36.dp))
                    Text(item.name, style = MaterialTheme.typography.bodyMedium, maxLines = 5, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                    Text(formatMoney(item.unitPriceCents * item.qty), style = MaterialTheme.typography.bodyMedium)
                }
            }
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            Line("Produtos", formatMoney(o.subtotalCents))
            Line(if (o.byCar) "Entrega (carro)" else "Entrega (moto)", if (o.deliveryFeeCents == 0) "Grátis" else formatMoney(o.deliveryFeeCents))
            Line("Total", formatMoney(o.totalCents), bold = true)
        }
    }
}

@Composable
private fun InfoCard(o: OrderDetail) {
    Card {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            Info("Entregar em", listOf(o.addressLine, o.addressDetail).filter { it.isNotBlank() }.joinToString("\n"))
            Info(
                "Pagamento na entrega",
                (o.payment?.title ?: "—") + (o.changeForCents?.let { " · troco para ${formatMoney(it)}" } ?: ""),
            )
            Info("Se faltar algum item", o.substitution.title)
            o.notes?.takeIf { it.isNotBlank() }?.let { Info("Observação", it) }
            o.createdAtMillis?.let { Info("Feito", Time.dayAndClock(it)) }
        }
    }
}

@Composable
private fun Info(label: String, value: String) {
    Column {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun Line(label: String, value: String, bold: Boolean = false) {
    Row(Modifier.fillMaxWidth()) {
        Text(label, style = if (bold) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Text(value, style = if (bold) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium, fontWeight = if (bold) FontWeight.Bold else null)
    }
}

@Composable
private fun Card(content: @Composable () -> Unit) {
    Surface(shape = CardShape, color = MaterialTheme.colorScheme.surfaceContainer, modifier = Modifier.fillMaxWidth()) { content() }
}
