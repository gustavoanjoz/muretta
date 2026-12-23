package com.muretta.app.ui.account

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.util.Masks
import com.muretta.app.designsystem.component.BottomAnchoredColumn
import com.muretta.app.designsystem.component.FormError
import com.muretta.app.designsystem.component.FormHeader
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.MurettaTextField
import com.muretta.app.ui.common.MurettaTopBar

/** Conta > Seus dados. Salvar precisa de internet; sem ela, o erro diz isso e os campos ficam como estão. */
@Composable
fun ProfileScreen(onBack: () -> Unit, onSaved: () -> Unit, viewModel: ProfileViewModel = hiltViewModel()) {
    val name by viewModel.name.collectAsStateWithLifecycle()
    val phone by viewModel.phone.collectAsStateWithLifecycle()
    val saving by viewModel.saving.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) { viewModel.savedEvent.collect { onSaved() } }

    Scaffold(topBar = { MurettaTopBar("Seus dados", onBack = onBack) }) { padding ->
        BottomAnchoredColumn(Modifier.padding(padding)) {
            FormHeader("Como a loja e o entregador veem você", "O celular é usado só para falar sobre a entrega.")
            FormError(error)
            MurettaTextField(
                value = name,
                onValueChange = viewModel::setName,
                label = "Nome e sobrenome",
                capitalization = KeyboardCapitalization.Words,
                autofill = ContentType.PersonFullName,
                enabled = !saving,
            )
            MurettaTextField(
                value = phone,
                onValueChange = viewModel::setPhone,
                label = "Celular com DDD",
                mask = Masks::phone,
                keyboardType = KeyboardType.Phone,
                imeAction = ImeAction.Done,
                onImeAction = viewModel::save,
                autofill = ContentType.PhoneNumber,
                enabled = !saving,
            )
            viewModel.email?.let {
                MurettaTextField(value = it, onValueChange = {}, label = "E-mail", enabled = false, supportingText = "O e-mail é a identidade da conta.")
            }
            PrimaryButton(
                "Salvar",
                onClick = viewModel::save,
                enabled = viewModel.canSave(name, phone),
                loading = saving,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}
