package com.zereboco.app.designsystem.component

import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.em
import com.zereboco.app.core.util.formatMoney
import com.zereboco.app.core.util.moneyParts
import com.zereboco.app.designsystem.theme.Bricolage

/** Preço com "R$" e centavos menores (pedido do Gustavo): R$ 18,90 → "R$" 18 ",90". */
@Composable
fun PriceText(
    cents: Int,
    modifier: Modifier = Modifier,
    style: TextStyle = MaterialTheme.typography.titleLarge,
    color: Color = Color.Unspecified,
) {
    val text = remember(cents) {
        val parts = moneyParts(cents)
        buildAnnotatedString {
            withStyle(SpanStyle(fontSize = 0.6.em, fontWeight = FontWeight.SemiBold)) {
                append(parts.currency)
                append('\u00A0')
            }
            append(parts.main)
            withStyle(SpanStyle(fontSize = 0.6.em, fontWeight = FontWeight.SemiBold)) { append(parts.decimals) }
        }
    }
    Text(
        text = text,
        modifier = modifier.semantics { contentDescription = formatMoney(cents) },
        style = style.merge(TextStyle(fontFamily = Bricolage, fontWeight = FontWeight.Bold)),
        color = color,
        maxLines = 1,
    )
}

/** Valor simples ("R$ 18,90") no estilo atual. */
@Composable
fun MoneyText(cents: Int, modifier: Modifier = Modifier, style: TextStyle = LocalTextStyle.current, color: Color = Color.Unspecified) {
    Text(formatMoney(cents), modifier = modifier, style = style, color = color, maxLines = 1)
}
