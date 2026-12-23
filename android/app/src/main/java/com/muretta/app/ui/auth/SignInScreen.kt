package com.muretta.app.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.platform.LocalAutofillManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.util.Masks
import com.muretta.app.designsystem.component.OutlinedWideButton
import com.muretta.app.designsystem.component.PasswordField
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.component.MurettaTextField
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing

@Composable
fun SignInScreen(
    onClose: () -> Unit,
    onSignedIn: (greeting: String) -> Unit,
    onSignUp: (contact: String) -> Unit,
    viewModel: SignInViewModel = hiltViewModel(),
) {
    val step by viewModel.step.collectAsStateWithLifecycle()
    val identifier by viewModel.identifier.collectAsStateWithLifecycle()
    val password by viewModel.password.collectAsStateWithLifecycle()
    val working by viewModel.working.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()
    val autofill = LocalAutofillManager.current
    var showForgot by rememberSaveable { mutableStateOf(false) }

    if (showForgot) {
        // O servidor ainda não troca senha por código: explica em vez de o botão não fazer nada.
        AlertDialog(
            onDismissRequest = { showForgot = false },
            title = { Text("Esqueci minha senha") },
            text = { Text("A troca de senha pelo e-mail chega numa próxima versão.") },
            confirmButton = { MurettaTextButton("Entendi", onClick = { showForgot = false }) },
        )
    }

    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                is SignInEvent.SignedIn -> {
                    autofill?.commit() // oferece salvar a senha no gerenciador de senhas
                    onSignedIn(event.greeting)
                }
                is SignInEvent.GoToSignUp -> onSignUp(event.contact)
            }
        }
    }

    val (title, subtitle) = when (step) {
        SignInStep.Choose -> "Entre ou crie sua conta" to "Escolha como quer continuar. Se ainda não tiver conta, a gente cria na hora."
        SignInStep.Identifier -> "Qual é o seu e-mail ou celular?" to "Se você já tem conta, pedimos a senha. Se não, criamos uma."
        SignInStep.Password -> "Que bom ver você" to "Digite a senha da conta $identifier."
    }

    AuthScaffold(
        title = title,
        subtitle = subtitle,
        error = error,
        firstStep = step == SignInStep.Choose,
        onBack = { if (!viewModel.back()) onClose() },
    ) {
        AnimatedContent(targetState = step, label = "etapa") { current ->
            Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
                when (current) {
                    SignInStep.Choose -> {
                        // Google e Apple: lugar reservado, como no iOS e no RN (precisam de cadastro no Google Cloud / conta Apple paga).
                        OutlinedWideButton("Continuar com Google", MurettaIcons.Google, onClick = {}, enabled = false, badge = "Em breve")
                        OutlinedWideButton("Continuar com Apple", MurettaIcons.Apple, onClick = {}, enabled = false, badge = "Em breve")
                        PrimaryButton(
                            "Continuar com e-mail ou celular",
                            onClick = viewModel::chooseEmailOrPhone,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Text(
                            "Teste: usuário admin, senha 123456.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                    SignInStep.Identifier -> {
                        MurettaTextField(
                            value = identifier,
                            onValueChange = viewModel::setIdentifier,
                            label = "E-mail ou celular com DDD",
                            mask = Masks::emailOrPhone,
                            keyboardType = KeyboardType.Email,
                            imeAction = ImeAction.Next,
                            onImeAction = viewModel::checkAccount,
                            autofill = ContentType.Username,
                            autoFocus = true,
                            enabled = !working,
                        )
                        PrimaryButton(
                            "Continuar",
                            onClick = viewModel::checkAccount,
                            enabled = identifier.isNotBlank(),
                            loading = working,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                    SignInStep.Password -> {
                        PasswordField(
                            value = password,
                            onValueChange = viewModel::setPassword,
                            onDone = viewModel::login,
                            autoFocus = true,
                        )
                        MurettaTextButton("Esqueci minha senha", onClick = { showForgot = true })
                        PrimaryButton(
                            "Entrar",
                            onClick = viewModel::login,
                            enabled = password.isNotEmpty(),
                            loading = working,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }
            }
        }
    }
}
