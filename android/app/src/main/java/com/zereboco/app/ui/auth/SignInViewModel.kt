package com.zereboco.app.ui.auth

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.AccountRepository
import com.zereboco.app.core.data.LookupResult
import com.zereboco.app.core.model.Contact
import com.zereboco.app.core.network.toAppError
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

enum class SignInStep { Choose, Identifier, Password }

sealed interface SignInEvent {
    /** Entrou: fecha a tela e mostra a saudação. */
    data class SignedIn(val greeting: String) : SignInEvent
    /** Não tem conta (ou não tem senha): segue para o cadastro com o contato já digitado. */
    data class GoToSignUp(val contact: String) : SignInEvent
}

/**
 * Entrada no padrão "Continuar com": escolha → e-mail ou celular → senha.
 * Etapa e contato sobrevivem à morte do processo (SavedStateHandle); a senha, de propósito, não.
 */
@HiltViewModel
class SignInViewModel @Inject constructor(
    private val saved: SavedStateHandle,
    private val account: AccountRepository,
) : ViewModel() {
    val step: StateFlow<SignInStep> = saved.getStateFlow(KEY_STEP, SignInStep.Choose)
    val identifier: StateFlow<String> = saved.getStateFlow(KEY_ID, "")

    private val _password = MutableStateFlow("")
    val password: StateFlow<String> = _password.asStateFlow()

    private val _working = MutableStateFlow(false)
    val working: StateFlow<Boolean> = _working.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    private val _events = MutableSharedFlow<SignInEvent>(extraBufferCapacity = 1)
    val events: SharedFlow<SignInEvent> = _events.asSharedFlow()

    fun setIdentifier(value: String) {
        saved[KEY_ID] = value
        _error.value = null
    }

    fun setPassword(value: String) {
        _password.value = value
        _error.value = null
    }

    fun chooseEmailOrPhone() = go(SignInStep.Identifier)

    /** Voltar uma etapa. Devolve false na primeira (a tela fecha). */
    fun back(): Boolean = when (step.value) {
        SignInStep.Choose -> false
        SignInStep.Identifier -> { go(SignInStep.Choose); true }
        SignInStep.Password -> { _password.value = ""; go(SignInStep.Identifier); true }
    }

    fun checkAccount() {
        if (_working.value) return
        val typed = identifier.value.trim()
        if (Contact.testAdmin(typed) != null) {
            go(SignInStep.Password)
            return
        }
        val contact = Contact.parse(typed)
        if (contact == null) {
            _error.value = "Digite um e-mail ou um celular com DDD."
            return
        }
        launchWorking {
            account.lookup(contact.value)
                .onSuccess { result ->
                    when (result) {
                        LookupResult.HasPassword -> go(SignInStep.Password)
                        LookupResult.NeedsSignUp -> _events.tryEmit(SignInEvent.GoToSignUp(typed))
                    }
                }
                .onFailure { _error.value = it.toAppError().message }
        }
    }

    fun login() {
        if (_working.value || _password.value.isEmpty()) return
        val typed = identifier.value.trim()
        val id = Contact.testAdmin(typed) ?: Contact.parse(typed)?.value ?: return
        launchWorking {
            account.passwordLogin(id, _password.value)
                .onSuccess { user ->
                    _password.value = ""
                    _events.tryEmit(SignInEvent.SignedIn(user?.firstName?.let { "Olá, $it!" } ?: "Você entrou."))
                }
                .onFailure { _error.value = it.toAppError().message }
        }
    }

    private fun go(next: SignInStep) {
        _error.value = null
        saved[KEY_STEP] = next
    }

    private fun launchWorking(block: suspend () -> Unit) {
        _working.value = true
        _error.value = null
        viewModelScope.launch {
            try {
                block()
            } finally {
                _working.value = false
            }
        }
    }

    private companion object {
        const val KEY_STEP = "etapa"
        const val KEY_ID = "contato"
    }
}
