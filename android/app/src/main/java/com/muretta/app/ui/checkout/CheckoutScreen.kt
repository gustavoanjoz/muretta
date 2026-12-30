package com.muretta.app.ui.checkout

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.designsystem.theme.isLargeText
import com.muretta.app.core.model.PaymentMethod
import com.muretta.app.core.model.Quote
import com.muretta.app.core.model.SubstitutionPolicy
import com.muretta.app.core.network.AppError
import com.muretta.app.core.util.Masks
import com.muretta.app.core.util.Time
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.FormError
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.SkeletonBox
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.component.MurettaTextField
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.common.MurettaTopBar

/**
 * Checkout: endereço, pagamento na entrega, o que fazer se faltar item e o total da cotação do
 * servidor. "Fazer pedido" só libera com a cotação em mãos e sem problemas.
 */
@Composable
fun CheckoutScreen(
    onBack: () -> Unit,
    onSignIn: () -> Unit,
    onChooseAddress: () -> Unit,
    onPlaced: (orderId: String) -> Unit,
    onOpenOrders: () -> Unit,
    viewModel: CheckoutViewModel = hiltViewModel(),
) {
    val cart by viewModel.cart.collectAsStateWithLifecycle()
    val address by viewModel.address.collectAsStateWithLifecycle()
    val signedIn by viewModel.signedIn.collectAsStateWithLifecycle()
    val quote by viewModel.quote.collectAsStateWithLifecycle()
    val payment by viewModel.payment.collectAsStateWithLifecycle()
    val substitution by viewModel.substitution.collectAsStateWithLifecycle()
    val changeFor by viewModel.changeFor.collectAsStateWithLifecycle()
    val notes by viewModel.notes.collectAsStateWithLifecycle()
    val send by viewModel.send.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) { viewModel.placed.collect(onPlaced) }

    val ready = (quote as? QuoteState.Ready)?.quote
    Scaffold(
        topBar = { MurettaTopBar("Finalizar pedido", onBack = onBack) },
        bottomBar = {
            if (signedIn && address != null && !cart.isEmpty) {
                Surface(color = MaterialTheme.colorScheme.surface, tonalElevation = 2.dp) {
                    Column(Modifier.navigationBarsPadding().imePadding().padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                        if (send == SendState.Unknown) {
                            PrimaryButton("Conferir se o pedido chegou", onClick = viewModel::checkAgain, modifier = Modifier.fillMaxWidth())
                            MurettaTextButton("Ver meus pedidos", onClick = onOpenOrders, modifier = Modifier.align(Alignment.CenterHorizontally))
                        } else {
                            PrimaryButton(
                                text = when (send) {
                                    SendState.Checking -> "Conferindo…"
                                    SendState.Sending -> "Enviando…"
                                    else -> ready?.let { "Fazer pedido · ${formatMoney(it.totalCents)}" } ?: "Fazer pedido"
                                },
                                onClick = viewModel::place,
                                enabled = ready?.canOrder == true,
                                loading = send == SendState.Sending || send == SendState.Checking,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }
                }
            }
        },
    ) { padding ->
        val modifier = Modifier.padding(padding).fillMaxSize()
        when {
            cart.isEmpty -> Box(modifier, contentAlignment = Alignment.Center) {
                StatusMessage(MurettaIcons.Cart, "Carrinho vazio", "Adicione produtos para fazer um pedido.", actionLabel = "Voltar", onAction = onBack)
            }
            !signedIn -> Box(modifier, contentAlignment = Alignment.Center) {
                StatusMessage(
                    MurettaIcons.User,
                    "Entre para pedir",
                    "A loja precisa saber quem recebe. Seu carrinho continua aqui.",
                    actionLabel = "Entrar ou criar conta",
                    onAction = onSignIn,
                )
            }
            address == null -> Box(modifier, contentAlignment = Alignment.Center) {
                StatusMessage(
                    MurettaIcons.MapPin,
                    "Onde vamos entregar?",
                    "Informe o endereço para a loja calcular a entrega.",
                    actionLabel = "Informar endereço",
                    onAction = onChooseAddress,
                )
            }
            else -> Column(
                modifier.verticalScroll(rememberScrollState()).padding(Spacing.md),
                verticalArrangement = Arrangement.spacedBy(Spacing.lg),
            ) {
                FormError(error)
                Section("Entregar em") {
                    Row(
                        Modifier.fillMaxWidth().clickable(onClick = onChooseAddress, role = Role.Button).padding(Spacing.md),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
                    ) {
                        MurettaIcon(MurettaIcons.MapPinFill, contentDescription = null, tint = MurettaTheme.colors.brand)
                        Column(Modifier.weight(1f)) {
                            Text(address!!.shortLine, style = MaterialTheme.typography.bodyLarge, maxLines = if (isLargeText()) 4 else 1, overflow = TextOverflow.Ellipsis)
                            Text(address!!.detailLine, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = if (isLargeText()) 4 else 1, overflow = TextOverflow.Ellipsis)
                        }
                        Text("Trocar", style = MaterialTheme.typography.labelLarge, color = MurettaTheme.colors.brandText)
                    }
                }

                Section("Resumo") {
                    QuoteSummary(quote, cart.store?.name.orEmpty(), cart.count, onRetry = viewModel::retryQuote)
                }

                Section("Pagamento na entrega") {
                    Column(Modifier.selectableGroup()) {
                        PaymentMethod.entries.forEachIndexed { i, m ->
                            if (i > 0) HorizontalDivider(Modifier.padding(start = 56.dp), color = MaterialTheme.colorScheme.outlineVariant)
                            ChoiceRow(m.title, m.subtitle, selected = payment == m, onSelect = { viewModel.setPayment(m) })
                        }
                    }
                }
                if (payment == PaymentMethod.Cash) {
                    MurettaTextField(
                        value = changeFor,
                        onValueChange = viewModel::setChangeFor,
                        label = "Troco para quanto? (deixe vazio se não precisar)",
                        mask = Masks::money,
                        keyboardType = KeyboardType.Number,
                        isError = ready?.let { viewModel.changeProblem(it.totalCents) } != null,
                        supportingText = ready?.let { viewModel.changeProblem(it.totalCents) },
                    )
                }

                Section("Se faltar algum item") {
                    Column(Modifier.selectableGroup()) {
                        SubstitutionPolicy.entries.forEachIndexed { i, p ->
                            if (i > 0) HorizontalDivider(Modifier.padding(start = 56.dp), color = MaterialTheme.colorScheme.outlineVariant)
                            ChoiceRow(p.title, null, selected = substitution == p, onSelect = { viewModel.setSubstitution(p) })
                        }
                    }
                }

                MurettaTextField(
                    value = notes,
                    onValueChange = viewModel::setNotes,
                    label = "Observação para a loja (opcional)",
                    capitalization = KeyboardCapitalization.Sentences,
                )
                Text(
                    "Você paga direto para o entregador. O valor final é o da loja no momento do pedido.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun QuoteSummary(state: QuoteState, storeName: String, count: Int, onRetry: () -> Unit) {
    Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        Text("$storeName · $count ${if (count == 1) "item" else "itens"}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        when (state) {
            QuoteState.Loading -> repeat(3) { SkeletonBox(Modifier.fillMaxWidth().heightIn(min = 18.dp)) }
            is QuoteState.Failed -> {
                FormError("Não deu para calcular a entrega. ${state.error.message}")
                MurettaTextButton("Tentar de novo", onClick = onRetry)
            }
            is QuoteState.Ready -> ReadyQuote(state.quote)
        }
    }
}

@Composable
private fun ReadyQuote(q: Quote) {
    Line("Produtos", formatMoney(q.subtotalCents))
    Line(
        if (q.byCar) "Entrega (carro)" else "Entrega (moto)",
        if (q.deliveryFeeCents == 0) "Grátis" else formatMoney(q.deliveryFeeCents),
        highlight = q.deliveryFeeCents == 0,
    )
    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
    Line("Total", formatMoney(q.totalCents), bold = true)
    q.promisedAtMillis?.let {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            MurettaIcon(MurettaIcons.Clock, contentDescription = null, size = 16.dp, tint = MurettaTheme.colors.success)
            Text("Chega até ${Time.clock(it)}", style = MaterialTheme.typography.bodyMedium, color = MurettaTheme.colors.successText)
        }
    }
    q.missingForFreeDeliveryCents?.takeIf { it > 0 }?.let {
        Text("Faltam ${formatMoney(it)} para o frete grátis.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    q.problems.forEach { code ->
        FormError(AppError.serverMessages[code] ?: "Não dá para pedir agora ($code).")
    }
}

@Composable
private fun Line(label: String, value: String, bold: Boolean = false, highlight: Boolean = false) {
    Row(Modifier.fillMaxWidth()) {
        Text(label, style = if (bold) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Text(
            value,
            style = if (bold) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            fontWeight = if (bold) FontWeight.Bold else null,
            color = if (highlight) MurettaTheme.colors.successText else MaterialTheme.colorScheme.onSurface,
        )
    }
}

@Composable
private fun Section(title: String, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        Text(title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(start = Spacing.xs).semantics { heading() })
        Surface(shape = CardShape, color = MaterialTheme.colorScheme.surfaceContainer, modifier = Modifier.fillMaxWidth()) { content() }
    }
}

@Composable
private fun ChoiceRow(title: String, subtitle: String?, selected: Boolean, onSelect: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .selectable(selected = selected, onClick = onSelect, role = Role.RadioButton)
            .padding(horizontal = Spacing.sm, vertical = Spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        RadioButton(selected = selected, onClick = null, colors = RadioButtonDefaults.colors(selectedColor = MurettaTheme.colors.brand), modifier = Modifier.padding(horizontal = Spacing.sm))
        Column(Modifier.padding(start = Spacing.sm)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
