package com.muretta.app.ui.merchant

import androidx.compose.foundation.clickable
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
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.model.OrderStatus
import com.muretta.app.core.model.PaymentMethod
import com.muretta.app.core.network.MerchantOrderDto
import com.muretta.app.core.util.Time
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.ErrorMessage
import com.muretta.app.designsystem.component.FormError
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.StaleDataNotice
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.common.MurettaTopBar
import com.muretta.app.ui.orders.StatusLabel

@Composable
fun MerchantScreen(onBack: () -> Unit, onOpenOrder: (String) -> Unit, viewModel: MerchantViewModel = hiltViewModel()) {
    viewModel.ticker.collectAsStateWithLifecycle() // atualiza a cada 30 s enquanto a tela está aberta
    val orders by viewModel.orders.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()
    val working by viewModel.working.collectAsStateWithLifecycle()
    val message by viewModel.message.collectAsStateWithLifecycle()
    var toStop by remember { mutableStateOf<Pair<MerchantOrderDto, OrderStatus>?>(null) }

    toStop?.let { (order, to) ->
        val reject = to == OrderStatus.Rejected
        AlertDialog(
            onDismissRequest = { toStop = null },
            title = { Text(if (reject) "Recusar pedido?" else "Cancelar pedido?") },
            text = { Text("O cliente é avisado na hora e o estoque volta para a loja.") },
            confirmButton = {
                TextButton(
                    onClick = { viewModel.advance(order, to); toStop = null },
                    colors = ButtonDefaults.textButtonColors(contentColor = MurettaTheme.colors.dangerText),
                ) { Text(if (reject) "Recusar" else "Cancelar pedido") }
            },
            dismissButton = { MurettaTextButton("Voltar", onClick = { toStop = null }) },
        )
    }

    Scaffold(topBar = { MurettaTopBar("Minha loja", onBack = onBack) }) { padding ->
        val list = orders
        LazyColumn(
            Modifier.padding(padding).fillMaxSize().navigationBarsPadding(),
            contentPadding = PaddingValues(Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            item(key = "loja") {
                Surface(shape = CardShape, color = MaterialTheme.colorScheme.surfaceContainer) {
                    Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                        Text("Receber pedidos", style = MaterialTheme.typography.titleMedium)
                        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                            OutlinedButton(onClick = { viewModel.setOpen(true) }, modifier = Modifier.weight(1f)) { Text("Abrir loja") }
                            OutlinedButton(
                                onClick = { viewModel.setOpen(false) },
                                modifier = Modifier.weight(1f),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = MurettaTheme.colors.dangerText),
                            ) { Text("Fechar loja") }
                        }
                    }
                }
            }
            if (message != null) item(key = "mensagem") { FormError(message) }
            when {
                list == null && error != null -> item(key = "erro") { ErrorMessage(error!!, onRetry = viewModel::reload) }
                list == null -> item(key = "carregando") { Box(Modifier.fillMaxWidth().heightIn(min = 120.dp)) }
                list.isEmpty() -> item(key = "vazio") {
                    StatusMessage(MurettaIcons.Store, "Nenhum pedido ainda", "Pedidos novos aparecem aqui sozinhos, a cada 30 segundos.")
                }
                else -> {
                    if (error != null) item(key = "aviso") { StaleDataNotice("Sem atualizar agora. Mostrando a última lista.", onRetry = viewModel::reload) }
                    items(list, key = { it.id }) { order ->
                        MerchantOrderCard(
                            order = order,
                            working = working == order.id,
                            onOpen = { onOpenOrder(order.id) },
                            onAdvance = { to -> viewModel.advance(order, to) },
                            onStop = { to -> toStop = order to to },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun MerchantOrderCard(
    order: MerchantOrderDto,
    working: Boolean,
    onOpen: () -> Unit,
    onAdvance: (OrderStatus) -> Unit,
    onStop: (OrderStatus) -> Unit,
) {
    val status = OrderStatus.fromId(order.status)
    Surface(shape = CardShape, color = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.clickable(onClick = onOpen).padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Pedido ${order.id.takeLast(6).uppercase()}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                Text(formatMoney(order.totalCents), style = MaterialTheme.typography.titleMedium)
            }
            StatusLabel(status)
            val details = listOfNotNull(
                Time.parseIso(order.createdAt)?.let { "Feito ${Time.dayAndClock(it)}" },
                Time.parseIso(order.promisedAt)?.takeIf { status.isActive }?.let { "entregar até ${Time.clock(it)}" },
                PaymentMethod.fromId(order.paymentMethod)?.title,
                if (order.vehicle == "carro") "carro" else null,
            )
            Text(details.joinToString(" · "), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (order.openIssues > 0) {
                Text("${order.openIssues} problema(s) aberto(s)", style = MaterialTheme.typography.labelLarge, color = MurettaTheme.colors.dangerText)
            }
            status.nextForStore()?.let { (next, label) ->
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.padding(top = Spacing.xs)) {
                    status.stopForStore()?.let { (stop, stopLabel) ->
                        OutlinedButton(
                            onClick = { onStop(stop) },
                            enabled = !working,
                            modifier = Modifier.heightIn(min = 52.dp),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = MurettaTheme.colors.dangerText),
                        ) { Text(stopLabel) }
                    }
                    PrimaryButton(label, onClick = { onAdvance(next) }, loading = working, modifier = Modifier.weight(1f))
                }
            }
        }
    }
}
