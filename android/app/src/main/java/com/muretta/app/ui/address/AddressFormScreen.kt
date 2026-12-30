package com.muretta.app.ui.address

import android.Manifest
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.model.PlaceType
import com.muretta.app.core.util.Masks
import com.muretta.app.designsystem.component.BottomAnchoredColumn
import com.muretta.app.designsystem.component.FormError
import com.muretta.app.designsystem.component.FormHeader
import com.muretta.app.designsystem.component.OutlinedWideButton
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.component.MurettaTextField
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.common.MurettaTopBar
import com.muretta.app.ui.shell.LocalConnectivity

@Composable
fun AddressFormScreen(onClose: () -> Unit, onSaved: () -> Unit, viewModel: AddressFormViewModel = hiltViewModel()) {
    val step by viewModel.step.collectAsStateWithLifecycle()
    val fields by viewModel.fields.collectAsStateWithLifecycle()
    val pin by viewModel.pin.collectAsStateWithLifecycle()
    val busy by viewModel.busy.collectAsStateWithLifecycle()
    val error by viewModel.error.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) { viewModel.savedEvent.collect { onSaved() } }
    val back = { if (!viewModel.back()) onClose() }
    BackHandler(onBack = back)

    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { result ->
        if (result.values.any { it }) viewModel.useMyLocation() else viewModel.permissionDenied()
    }

    Scaffold(
        topBar = { MurettaTopBar("Novo endereço", onBack = back) },
        bottomBar = {
            if (step == AddressStep.Details) {
                Surface(color = MaterialTheme.colorScheme.surface) {
                    PrimaryButton(
                        "Salvar endereço",
                        onClick = viewModel::save,
                        enabled = viewModel.canSave(fields),
                        loading = busy != null,
                        modifier = Modifier.fillMaxWidth().navigationBarsPadding().imePadding().padding(Spacing.md),
                    )
                }
            }
        },
    ) { padding ->
        when (step) {
            AddressStep.Find -> BottomAnchoredColumn(Modifier.padding(padding)) {
                FormHeader("Onde vamos entregar?", "Digite o CEP ou use a localização do celular.")
                FormError(error)
                BusyLine(busy)
                MurettaTextField(
                    value = fields.cep,
                    onValueChange = { v -> viewModel.update { it.copy(cep = v) } },
                    label = "CEP",
                    mask = Masks::cep,
                    keyboardType = KeyboardType.Number,
                    imeAction = ImeAction.Search,
                    onImeAction = viewModel::findCep,
                    autofill = ContentType.PostalCode,
                    autoFocus = true,
                    enabled = busy == null,
                )
                PrimaryButton(
                    "Buscar CEP",
                    onClick = viewModel::findCep,
                    enabled = fields.cep.filter(Char::isDigit).length == 8,
                    loading = busy != null,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedWideButton(
                    "Usar minha localização",
                    MurettaIcons.MapPin,
                    enabled = busy == null,
                    onClick = {
                        permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                    },
                )
                MurettaTextButton("Não sei o CEP", onClick = viewModel::fillManually, modifier = Modifier.align(Alignment.CenterHorizontally))
            }
            AddressStep.Details -> DetailsForm(
                fields = fields,
                pin = pin,
                error = error,
                onChange = viewModel::update,
                onMovePin = viewModel::movePin,
                modifier = Modifier.padding(padding),
            )
        }
    }
}

@Composable
private fun BusyLine(busy: String?) {
    if (busy == null) return
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp, color = MurettaTheme.colors.brand)
        Text(busy, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun DetailsForm(
    fields: AddressFields,
    pin: com.muretta.app.core.model.GeoPoint?,
    error: String?,
    onChange: ((AddressFields) -> AddressFields) -> Unit,
    onMovePin: (com.muretta.app.core.model.GeoPoint) -> Unit,
    modifier: Modifier = Modifier,
) {
    // Economia de dados ligada: o mapa só abre se a pessoa pedir (cada quadro do mapa é download).
    val saveData = LocalConnectivity.current.saveData
    var showMap by rememberSaveable { mutableStateOf(!saveData) }

    Column(
        modifier
            .verticalScroll(rememberScrollState())
            .imePadding()
            .padding(Spacing.md),
        verticalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        FormHeader("Confira o endereço", "Complete o número e o que ajuda o entregador a achar.")
        FormError(error)
        if (pin != null && showMap) {
            AddressMap(
                center = pin,
                onCenterChange = onMovePin,
                modifier = Modifier.fillMaxWidth().height(220.dp).clip(CardShape),
            )
            Text(
                "Arraste o mapa até o portão, se o pino não estiver no lugar certo.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else if (pin != null) {
            OutlinedWideButton("Ajustar no mapa", MurettaIcons.MapPin, onClick = { showMap = true })
        }

        MurettaTextField(fields.cep, { v -> onChange { it.copy(cep = v) } }, "CEP", mask = Masks::cep, keyboardType = KeyboardType.Number, autofill = ContentType.PostalCode)
        MurettaTextField(
            fields.street, { v -> onChange { it.copy(street = v.take(120)) } }, "Rua",
            capitalization = KeyboardCapitalization.Words, autofill = ContentType.AddressStreet,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            MurettaTextField(
                fields.number, { v -> onChange { it.copy(number = v.take(10)) } }, "Número",
                modifier = Modifier.weight(1f), keyboardType = KeyboardType.Number, enabled = !fields.noNumber,
                autoFocus = fields.number.isBlank() && fields.street.isNotBlank(),
            )
            Row(
                Modifier
                    .weight(1f)
                    .toggleable(value = fields.noNumber, role = Role.Checkbox, onValueChange = { v -> onChange { it.copy(noNumber = v, number = if (v) "" else it.number) } }),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Checkbox(checked = fields.noNumber, onCheckedChange = null, colors = CheckboxDefaults.colors(checkedColor = MurettaTheme.colors.brand))
                Text("Sem número", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(start = Spacing.sm))
            }
        }
        MurettaTextField(fields.complement, { v -> onChange { it.copy(complement = v.take(60)) } }, "Complemento (apto, bloco, casa 2)", capitalization = KeyboardCapitalization.Sentences)
        MurettaTextField(fields.district, { v -> onChange { it.copy(district = v.take(60)) } }, "Bairro", capitalization = KeyboardCapitalization.Words)
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            MurettaTextField(
                fields.city, { v -> onChange { it.copy(city = v.take(60)) } }, "Cidade",
                modifier = Modifier.weight(1f), capitalization = KeyboardCapitalization.Words, autofill = ContentType.AddressLocality,
            )
            MurettaTextField(
                fields.state, { v -> onChange { it.copy(state = v) } }, "UF",
                modifier = Modifier.width(88.dp), mask = Masks::uf, capitalization = KeyboardCapitalization.Characters, autofill = ContentType.AddressRegion,
            )
        }
        MurettaTextField(
            fields.reference, { v -> onChange { it.copy(reference = v.take(80)) } }, "Ponto de referência (ex.: portão azul)",
            capitalization = KeyboardCapitalization.Sentences,
        )

        Text("Tipo de lugar", style = MaterialTheme.typography.titleSmall, modifier = Modifier.semantics { heading() })
        FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            PlaceType.entries.forEach { type ->
                FilterChip(
                    selected = fields.placeType == type,
                    onClick = { onChange { it.copy(placeType = type) } },
                    label = { Text(type.title) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = MaterialTheme.colorScheme.secondaryContainer,
                        selectedLabelColor = MaterialTheme.colorScheme.onSecondaryContainer,
                    ),
                )
            }
        }

        Text("Quem recebe (opcional)", style = MaterialTheme.typography.titleSmall, modifier = Modifier.semantics { heading() })
        MurettaTextField(
            fields.recipientName, { v -> onChange { it.copy(recipientName = v.take(80)) } }, "Nome",
            capitalization = KeyboardCapitalization.Words, autofill = ContentType.PersonFullName,
        )
        MurettaTextField(
            fields.recipientPhone, { v -> onChange { it.copy(recipientPhone = v) } }, "Celular com DDD",
            mask = Masks::phone, keyboardType = KeyboardType.Phone, imeAction = ImeAction.Done, autofill = ContentType.PhoneNumber,
        )
    }
}
