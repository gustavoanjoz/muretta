package com.muretta.app.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.platform.LocalAutofillManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.model.Contact
import com.muretta.app.core.util.Masks
import com.muretta.app.designsystem.component.OtpField
import com.muretta.app.designsystem.component.PasswordField
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.component.MurettaTextField
import com.muretta.app.designsystem.theme.Spacing

@Composable
fun SignUpScreen(
    onClose: () -> Unit,
    onDone: (message: String) -> Unit,
    viewModel: SignUpViewModel = hiltViewModel(),
) {
    val step by viewModel.step.collectAsStateWithLifecycle()
    val contactText by viewModel.contactText.collectAsStateWithLifecycle()
    val other by viewModel.other.collectAsStateWithLifecycle()
    val code by viewModel.code.collectAsStateWithLifecycle()
    val first by viewModel.firstName.collectAsStateWithLifecycle()
    val last by viewModel.lastName.collectAsStateWithLifecycle()
    val password by viewModel.password.collectAsStateWithLifecycle()
    val devCode by viewModel.devCode.collectAsStateWithLifecycle()
    val working by viewModel.working.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()
    val resendIn by viewModel.resendIn.collectAsStateWithLifecycle()
    val autofill = LocalAutofillManager.current

    LaunchedEffect(viewModel) {
        viewModel.done.collect {
            autofill?.commit()
            onDone(it)
        }
    }

    val startedWithEmail = viewModel.contact is Contact.Email
    val title = when (step) {
        SignUpStep.Contact -> "Qual é o seu e-mail ou celular?"
        SignUpStep.Email -> "E o seu e-mail?"
        SignUpStep.Code -> "Digite o código"
        SignUpStep.Name -> "Como você se chama?"
        SignUpStep.Finish -> "Falta pouco"
    }
    val subtitle = when (step) {
        SignUpStep.Contact -> "É com ele que você vai entrar no app."
        SignUpStep.Email -> "Mandamos o código de confirmação para o e-mail. Ele também recebe recibos e avisos."
        SignUpStep.Code -> "Enviamos um código de ${SignUpViewModel.CODE_LENGTH} números para ${viewModel.verificationEmail.orEmpty()}."
        SignUpStep.Name -> "Seu nome aparece para a loja e para o entregador."
        SignUpStep.Finish ->
            if (startedWithEmail) "Informe seu celular com DDD (para o entregador falar com você) e crie uma senha."
            else "Crie uma senha para entrar com seu celular ou e-mail."
    }
    val canContinue = viewModel.canContinue(step, contactText, other, code, first, last, password)

    AuthScaffold(
        title = title,
        subtitle = subtitle,
        error = error,
        firstStep = step == SignUpStep.Contact,
        barTitle = "Criar conta",
        onBack = { if (!viewModel.back()) onClose() },
    ) {
        AnimatedContent(targetState = step, label = "etapa") { current ->
            Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
                when (current) {
                    SignUpStep.Contact -> MurettaTextField(
                        value = contactText,
                        onValueChange = viewModel::setContact,
                        label = "E-mail ou celular com DDD",
                        mask = Masks::emailOrPhone,
                        keyboardType = KeyboardType.Email,
                        onImeAction = viewModel::next,
                        autofill = ContentType.Username,
                        autoFocus = true,
                    )
                    SignUpStep.Email -> MurettaTextField(
                        value = other,
                        onValueChange = viewModel::setOther,
                        label = "E-mail",
                        keyboardType = KeyboardType.Email,
                        onImeAction = viewModel::next,
                        autofill = ContentType.EmailAddress,
                        autoFocus = true,
                    )
                    SignUpStep.Code -> {
                        OtpField(
                            value = code,
                            onValueChange = viewModel::setCode,
                            onComplete = viewModel::verify,
                            enabled = !working,
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                if (resendIn > 0) "Pedir outro código em ${resendIn}s" else "Não chegou? Olhe o spam.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.weight(1f),
                            )
                            if (resendIn == 0) MurettaTextButton("Reenviar", onClick = viewModel::resend)
                        }
                        devCode?.let { dev ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    "Servidor de teste: código $dev.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.weight(1f),
                                )
                                MurettaTextButton("Usar código", onClick = viewModel::useDevCode)
                            }
                        }
                    }
                    SignUpStep.Name -> {
                        MurettaTextField(
                            value = first,
                            onValueChange = viewModel::setFirstName,
                            label = "Nome",
                            capitalization = KeyboardCapitalization.Words,
                            autofill = ContentType.PersonFirstName,
                            autoFocus = true,
                        )
                        MurettaTextField(
                            value = last,
                            onValueChange = viewModel::setLastName,
                            label = "Sobrenome",
                            capitalization = KeyboardCapitalization.Words,
                            imeAction = ImeAction.Done,
                            onImeAction = viewModel::next,
                            autofill = ContentType.PersonLastName,
                        )
                    }
                    SignUpStep.Finish -> {
                        if (startedWithEmail) {
                            MurettaTextField(
                                value = other,
                                onValueChange = viewModel::setOther,
                                label = "Celular com DDD",
                                mask = Masks::phone,
                                keyboardType = KeyboardType.Phone,
                                autofill = ContentType.PhoneNumber,
                                autoFocus = true,
                            )
                        }
                        PasswordField(
                            value = password,
                            onValueChange = viewModel::setPassword,
                            newPassword = true,
                            onDone = viewModel::next,
                            supportingText = "Pelo menos ${SignUpViewModel.MIN_PASSWORD} caracteres",
                            autoFocus = !startedWithEmail,
                        )
                    }
                }
                if (current != SignUpStep.Code) {
                    PrimaryButton(
                        if (current == SignUpStep.Finish) "Criar conta" else "Continuar",
                        onClick = viewModel::next,
                        enabled = canContinue,
                        loading = working,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
        }
    }
}
