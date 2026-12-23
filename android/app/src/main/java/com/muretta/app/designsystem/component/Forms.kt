package com.muretta.app.designsystem.component

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme

/**
 * Tela de formulário com o conteúdo encostado embaixo (regra de design: perto do polegar e do
 * teclado). Rola quando não cabe (fonte grande, tela pequena) e sobe junto com o teclado.
 */
@Composable
fun BottomAnchoredColumn(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    BoxWithConstraints(modifier.fillMaxSize().imePadding()) {
        val minHeight = maxHeight
        Column(
            Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .heightIn(min = minHeight)
                .navigationBarsPadding()
                .padding(Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.md, Alignment.Bottom),
            content = content,
        )
    }
}

/** Título e subtítulo de uma etapa (uma pergunta por tela, como no iFood). */
@Composable
fun FormHeader(title: String, subtitle: String?) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        Text(title, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
        if (!subtitle.isNullOrBlank()) {
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

/** Erro do formulário, lido em voz alta pelo TalkBack assim que aparece. */
@Composable
fun FormError(message: String?) {
    if (message.isNullOrBlank()) return
    Row(
        Modifier.semantics { liveRegion = LiveRegionMode.Polite },
        horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
        verticalAlignment = Alignment.Top,
    ) {
        MurettaIcon(MurettaIcons.WarningFill, contentDescription = null, size = 18.dp, tint = MurettaTheme.colors.dangerText)
        Text(message, style = MaterialTheme.typography.bodyMedium, color = MurettaTheme.colors.dangerText)
    }
}

/**
 * Campo de texto do app. [mask] formata enquanto a pessoa digita (regra: máscara em todo campo
 * com formato conhecido); o cursor vai para o fim quando a máscara muda o tamanho do texto.
 * [autofill] diz ao Android o que é o campo (gerenciador de senhas, e-mail salvo).
 */
@Composable
fun MurettaTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    mask: ((String) -> String)? = null,
    keyboardType: KeyboardType = KeyboardType.Text,
    capitalization: KeyboardCapitalization = KeyboardCapitalization.None,
    imeAction: ImeAction = ImeAction.Next,
    onImeAction: (() -> Unit)? = null,
    autofill: ContentType? = null,
    enabled: Boolean = true,
    isError: Boolean = false,
    supportingText: String? = null,
    autoFocus: Boolean = false,
    visualTransformation: VisualTransformation = VisualTransformation.None,
    trailing: (@Composable () -> Unit)? = null,
) {
    // TextFieldValue local para controlar o cursor quando a máscara muda o texto.
    var field by remember { mutableStateOf(TextFieldValue(value, TextRange(value.length))) }
    // Texto trocado por fora (ex.: "Usar código", outra etapa): segue o valor novo com o cursor no fim.
    val shown = if (field.text == value) field else TextFieldValue(value, TextRange(value.length))
    val focus = remember { FocusRequester() }
    if (autoFocus) LaunchedEffect(Unit) { runCatching { focus.requestFocus() } }

    OutlinedTextField(
        value = shown,
        onValueChange = { next ->
            val masked = mask?.invoke(next.text) ?: next.text
            field = if (masked == next.text) next else TextFieldValue(masked, TextRange(masked.length))
            if (masked != value) onValueChange(masked)
        },
        label = { Text(label) },
        modifier = modifier
            .fillMaxWidth()
            .focusRequester(focus)
            .semantics { if (autofill != null) contentType = autofill },
        enabled = enabled,
        isError = isError,
        singleLine = true,
        shape = MaterialTheme.shapes.medium,
        visualTransformation = visualTransformation,
        trailingIcon = trailing,
        supportingText = if (supportingText != null) { { Text(supportingText) } } else null,
        keyboardOptions = KeyboardOptions(
            keyboardType = keyboardType,
            capitalization = capitalization,
            imeAction = imeAction,
            autoCorrectEnabled = keyboardType == KeyboardType.Text && capitalization != KeyboardCapitalization.None,
        ),
        keyboardActions = KeyboardActions(onAny = { onImeAction?.invoke() }),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = MurettaTheme.colors.brand,
            focusedLabelColor = MurettaTheme.colors.brandText,
            cursorColor = MurettaTheme.colors.brand,
        ),
    )
}

/** Senha com botão de mostrar/esconder. [newPassword] avisa o gerenciador de senhas que é para criar uma. */
@Composable
fun PasswordField(
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Senha",
    newPassword: Boolean = false,
    onDone: (() -> Unit)? = null,
    supportingText: String? = null,
    autoFocus: Boolean = false,
) {
    var visible by rememberSaveable { mutableStateOf(false) }
    MurettaTextField(
        value = value,
        onValueChange = onValueChange,
        label = label,
        modifier = modifier,
        keyboardType = KeyboardType.Password,
        imeAction = ImeAction.Done,
        onImeAction = onDone,
        autofill = if (newPassword) ContentType.NewPassword else ContentType.Password,
        supportingText = supportingText,
        autoFocus = autoFocus,
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        trailing = {
            IconButton(onClick = { visible = !visible }) {
                MurettaIcon(
                    if (visible) MurettaIcons.EyeSlash else MurettaIcons.Eye,
                    contentDescription = if (visible) "Esconder senha" else "Mostrar senha",
                )
            }
        },
    )
}

/**
 * Código de verificação em caixas (regra de design): um campo só por trás, então colar e o
 * preenchimento automático do Android (SMS ou teclado) funcionam; ao completar, avança sozinho.
 */
@Composable
fun OtpField(
    value: String,
    onValueChange: (String) -> Unit,
    onComplete: (String) -> Unit,
    modifier: Modifier = Modifier,
    length: Int = 6,
    enabled: Boolean = true,
) {
    val focus = remember { FocusRequester() }
    var focused by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { runCatching { focus.requestFocus() } }
    BasicTextField(
        value = TextFieldValue(value, TextRange(value.length)),
        onValueChange = { next ->
            val digits = next.text.filter(Char::isDigit).take(length)
            if (digits != value) {
                onValueChange(digits)
                if (digits.length == length) onComplete(digits)
            }
        },
        enabled = enabled,
        modifier = modifier
            .focusRequester(focus)
            .onFocusChanged { focused = it.isFocused }
            .semantics {
                contentType = ContentType.SmsOtpCode
                contentDescription = "Código de $length números"
            },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done),
        singleLine = true,
        decorationBox = {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                repeat(length) { index ->
                    val char = value.getOrNull(index)
                    val current = focused && (index == value.length || (index == length - 1 && value.length == length))
                    Box(
                        Modifier
                            .weight(1f)
                            .widthIn(max = 56.dp)
                            .aspectRatio(0.82f)
                            .border(
                                BorderStroke(
                                    if (current) 2.dp else 1.dp,
                                    if (current) MurettaTheme.colors.brand else MaterialTheme.colorScheme.outline,
                                ),
                                MaterialTheme.shapes.medium,
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            char?.toString().orEmpty(),
                            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.SemiBold),
                            textAlign = TextAlign.Center,
                        )
                    }
                }
            }
        },
    )
}

/** Botão de contorno largo (alternativas de entrada: Google, Apple, e-mail). */
@Composable
fun OutlinedWideButton(
    text: String,
    icon: Int,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    badge: String? = null,
) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.fillMaxWidth().heightIn(min = 52.dp),
        shape = MaterialTheme.shapes.extraLarge,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            MurettaIcon(icon, contentDescription = null, size = 20.dp)
            Text(text, style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold))
            if (badge != null) {
                Surface(shape = MaterialTheme.shapes.small, color = MaterialTheme.colorScheme.surfaceContainerHighest) {
                    Text(
                        badge,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(horizontal = Spacing.sm, vertical = 2.dp),
                    )
                }
            }
        }
    }
}

/** Avatar redondo com as iniciais (sem foto ainda). [onBrand] = sobre o topo laranja da Início. */
@Composable
fun InitialsAvatar(initials: String, size: Dp, modifier: Modifier = Modifier, onBrand: Boolean = false) {
    val background = if (onBrand) Color.White.copy(alpha = 0.2f) else MaterialTheme.colorScheme.secondaryContainer
    val content = if (onBrand) Color.White else MaterialTheme.colorScheme.onSecondaryContainer
    Box(modifier.size(size).clip(CircleShape).background(background), contentAlignment = Alignment.Center) {
        if (initials.isBlank()) {
            MurettaIcon(MurettaIcons.User, contentDescription = null, size = size * 0.45f, tint = content, scales = false)
        } else {
            Text(
                initials,
                color = content,
                style = if (size >= 64.dp) MaterialTheme.typography.headlineSmall else MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
            )
        }
    }
}
