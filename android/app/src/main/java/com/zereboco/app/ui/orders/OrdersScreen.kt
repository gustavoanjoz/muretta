package com.zereboco.app.ui.orders

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.zereboco.app.core.model.OrderStatus
import com.zereboco.app.core.model.OrderSummary
import com.zereboco.app.core.util.Time
import com.zereboco.app.core.util.formatMoney
import com.zereboco.app.designsystem.component.ErrorMessage
import com.zereboco.app.designsystem.component.StaleDataNotice
import com.zereboco.app.designsystem.component.StatusMessage
import com.zereboco.app.designsystem.component.StoreAvatar
import com.zereboco.app.designsystem.icon.ZeIcon
import com.zereboco.app.designsystem.icon.ZeIcons
import com.zereboco.app.designsystem.theme.Spacing
import com.zereboco.app.designsystem.theme.ZeTheme
import com.zereboco.app.ui.common.ZeTopBar
import com.zereboco.app.ui.shell.LocalConnectivity

/** Pedidos: abre com o que está guardado no aparelho e atualiza; puxar para atualizar. */
@Composable
fun OrdersScreen(
    contentPadding: PaddingValues,
    onBrowse: () -> Unit,
    onSignIn: () -> Unit,
    onOpenOrder: (String) -> Unit,
    viewModel: OrdersViewModel = hiltViewModel(),
) {
    val signedIn by viewModel.signedIn.collectAsStateWithLifecycle()
    val list by viewModel.list.collectAsStateWithLifecycle()
    val refreshing by viewModel.refreshing.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()
    val online = LocalConnectivity.current.isOnline
    // Internet voltou: atualiza sozinho.
    LaunchedEffect(online) { if (online && error?.isConnectivity == true) viewModel.refresh() }

    Scaffold(topBar = { ZeTopBar("Pedidos") }) { padding ->
        val modifier = Modifier
            .fillMaxSize()
            .padding(top = padding.calculateTopPadding(), bottom = contentPadding.calculateBottomPadding())
        val orders = list
        when {
            !signedIn -> Centered(modifier) {
                StatusMessage(ZeIcons.Orders, "Entre para ver seus pedidos", "Seus pedidos e a entrega ao vivo aparecem aqui.", actionLabel = "Entrar ou criar conta", onAction = onSignIn)
            }
            orders == null -> Box(modifier)
            orders.isEmpty() && error != null -> Centered(modifier) { ErrorMessage(error!!, onRetry = viewModel::refresh) }
            orders.isEmpty() && !refreshing -> Centered(modifier) {
                StatusMessage(ZeIcons.Orders, "Nenhum pedido ainda", "Quando você pedir, acompanha aqui cada etapa até a entrega.", actionLabel = "Começar a comprar", onAction = onBrowse)
            }
            else -> PullToRefreshBox(isRefreshing = refreshing, onRefresh = viewModel::refresh, modifier = modifier) {
                LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxSize()) {
                    if (error != null && orders.isNotEmpty()) {
                        item(key = "aviso") { StaleDataNotice("Mostrando os pedidos salvos no aparelho.", onRetry = viewModel::refresh) }
                    }
                    items(orders, key = { it.id }, contentType = { "pedido" }) { order -> OrderRow(order, onClick = { onOpenOrder(order.id) }) }
                }
            }
        }
    }
}

@Composable
private fun Centered(modifier: Modifier, content: @Composable () -> Unit) {
    Box(modifier.verticalScroll(rememberScrollState()), contentAlignment = Alignment.Center) { content() }
}

@Composable
private fun OrderRow(order: OrderSummary, onClick: () -> Unit) {
    val whenText = order.createdAtMillis?.let { Time.dayAndClock(it) }.orEmpty()
    Surface(shape = MaterialTheme.shapes.medium, color = MaterialTheme.colorScheme.surfaceContainer) {
        Row(
            Modifier
                .fillMaxWidth()
                .clickable(onClick = onClick)
                .clearAndSetSemantics {
                    contentDescription = "Pedido em ${order.storeName}, ${order.status.title}, ${formatMoney(order.totalCents)}, $whenText"
                    role = Role.Button
                }
                .padding(Spacing.md),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.md),
        ) {
            StoreAvatar(order.storeName, null, size = 40.dp)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(order.storeName, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                StatusLabel(order.status)
                Text("$whenText · ${formatMoney(order.totalCents)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            ZeIcon(ZeIcons.CaretRight, contentDescription = null, size = 16.dp, tint = MaterialTheme.colorScheme.outline)
        }
    }
}

/** Status com cor: verde entregue, vermelho cancelado/recusado, laranja escuro em andamento. */
@Composable
fun StatusLabel(status: OrderStatus) {
    val color = when (status) {
        OrderStatus.Delivered -> ZeTheme.colors.successText
        OrderStatus.Canceled, OrderStatus.Rejected -> ZeTheme.colors.dangerText
        else -> ZeTheme.colors.brandText
    }
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        ZeIcon(
            when (status) {
                OrderStatus.Delivered -> ZeIcons.CheckFill
                OrderStatus.Canceled, OrderStatus.Rejected -> ZeIcons.WarningFill
                OrderStatus.OutForDelivery -> ZeIcons.Motorcycle
                else -> ZeIcons.Clock
            },
            contentDescription = null,
            size = 14.dp,
            tint = color,
            modifier = Modifier.size(14.dp),
        )
        Text(status.title, style = MaterialTheme.typography.labelLarge, color = color)
    }
}
