package com.zereboco.app.ui.auth

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import com.zereboco.app.core.data.AccountRepository
import com.zereboco.app.core.model.Contact
import com.zereboco.app.core.network.toAppError
import com.zereboco.app.ui.navigation.SignUpRoute
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

enum class SignUpStep { Contact, Email, Code, Name, Finish }

/**
 * Cadastro no conceito do iFood, uma pergunta por tela (igual iOS e RN):
 * contato → (começou pelo celular: e-mail) → código no e-mail → nome → o outro contato e a senha.
 * O código vai sempre para o e-mail, porque SMS custa dinheiro.
 */
@HiltViewModel
class SignUpViewModel @Inject constructor(
    private val saved: SavedStateHandle,
    private val account: AccountRepository,
) : ViewModel() {
    private val route = saved.toRoute<SignUpRoute>()

    val step: StateFlow<SignUpStep> = saved.getStateFlow(KEY_STEP, SignUpStep.Contact)
    val contactText: StateFlow<String> = saved.getStateFlow(KEY_CONTACT, route.contact.orEmpty())
    val other: StateFlow<String> = saved.getStateFlow(KEY_OTHER, "")
    val firstName: StateFlow<String> = saved.getStateFlow(KEY_FIRST, "")
    val lastName: StateFlow<String> = saved.getStateFlow(KEY_LAST, "")
    val devCode: StateFlow<String?> = saved.getStateFlow<String?>(KEY_DEV, null)

    private val _code = MutableStateFlow("")
    val code: StateFlow<String> = _code.asStateFlow()

    private val _password = MutableStateFlow("")
    val password: StateFlow<String> = _password.asStateFlow()

    private val _working = MutableStateFlow(false)
    val working: StateFlow<Boolean> = _working.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    /** Segundos até poder pedir outro código (evita bater no limite do servidor). */
    private val _resendIn = MutableStateFlow(0)
    val resendIn: StateFlow<Int> = _resendIn.asStateFlow()
    private var countdown: Job? = null

    private val _done = MutableSharedFlow<String>(extraBufferCapacity = 1)
    /** Conta criada: mensagem de boas-vindas. */
    val done: SharedFlow<String> = _done.asSharedFlow()

    val contact: Contact? get() = Contact.parse(contactText.value)
    private val otherContact: Contact? get() = Contact.parse(other.value)

    /** E-mail que recebe o código: o contato, ou o e-mail pedido a quem começou pelo celular. */
    val verificationEmail: String?
        get() = (contact as? Contact.Email)?.value ?: (otherContact as? Contact.Email)?.value

    init {
        // Vindo do "Continuar com" com um contato válido: pula a primeira pergunta.
        if (step.value == SignUpStep.Contact && contact != null && route.contact != null) next()
    }

    fun canContinue(step: SignUpStep, contactText: String, other: String, code: String, first: String, last: String, password: String): Boolean {
        val c = Contact.parse(contactText)
        val o = Contact.parse(other)
        return when (step) {
            SignUpStep.Contact -> c != null
            SignUpStep.Email -> o is Contact.Email
            SignUpStep.Code -> code.length == CODE_LENGTH
            SignUpStep.Name -> first.isNotBlank() && last.isNotBlank()
            SignUpStep.Finish -> password.length >= MIN_PASSWORD && o != null && c != null && o::class != c::class
        }
    }

    fun setContact(value: String) = set(KEY_CONTACT, value)
    fun setOther(value: String) = set(KEY_OTHER, value)
    fun setFirstName(value: String) = set(KEY_FIRST, value.take(40))
    fun setLastName(value: String) = set(KEY_LAST, value.take(60))
    fun setCode(value: String) { _code.value = value; _error.value = null }
    fun setPassword(value: String) { _password.value = value; _error.value = null }

    fun next() {
        if (_working.value) return
        _error.value = null
        when (step.value) {
            SignUpStep.Contact -> when (val c = contact) {
                null -> _error.value = "Digite um e-mail ou um celular com DDD."
                is Contact.Phone -> { saved[KEY_OTHER] = ""; go(SignUpStep.Email) }
                is Contact.Email -> sendCode(c.value)
            }
            SignUpStep.Email -> (otherContact as? Contact.Email)?.let { sendCode(it.value) }
                ?: run { _error.value = "Digite um e-mail válido." }
            SignUpStep.Code -> verify(_code.value)
            SignUpStep.Name -> {
                // Quem começou pelo e-mail ainda vai dar o celular; quem começou pelo celular já deu o e-mail.
                if (contact is Contact.Email) saved[KEY_OTHER] = ""
                go(SignUpStep.Finish)
            }
            SignUpStep.Finish -> createAccount()
        }
    }

    fun back(): Boolean {
        _error.value = null
        val previous = when (step.value) {
            SignUpStep.Contact -> return false
            SignUpStep.Email -> SignUpStep.Contact
            SignUpStep.Code -> if (contact is Contact.Phone) SignUpStep.Email else SignUpStep.Contact
            // Depois de confirmar o código a conta já existe; voltar para o código não faz sentido.
            SignUpStep.Name -> return false
            SignUpStep.Finish -> SignUpStep.Name
        }
        go(previous)
        return true
    }

    fun resend() {
        val email = verificationEmail ?: return
        if (_resendIn.value == 0) sendCode(email)
    }

    fun useDevCode() {
        val dev = devCode.value ?: return
        _code.value = dev
        verify(dev)
    }

    fun verify(typed: String) {
        val email = verificationEmail ?: return
        if (typed.length != CODE_LENGTH || _working.value) return
        launchWorking {
            account.verifyEmailCode(email, typed)
                .onSuccess { go(SignUpStep.Name) }
                .onFailure {
                    _error.value = it.toAppError().message
                    _code.value = ""
                }
        }
    }

    private fun sendCode(email: String) {
        launchWorking {
            account.startEmailCode(email)
                .onSuccess { dev ->
                    saved[KEY_DEV] = dev
                    _code.value = ""
                    startCountdown()
                    go(SignUpStep.Code)
                }
                .onFailure { _error.value = it.toAppError().message }
        }
    }

    private fun createAccount() {
        val c = contact ?: return
        val o = otherContact ?: return
        val phone = (c as? Contact.Phone)?.value ?: (o as? Contact.Phone)?.value
        val first = firstName.value.trim()
        val name = "$first ${lastName.value.trim()}"
        launchWorking {
            account.finishSignUp(_password.value, name, phone)
                .onSuccess {
                    _password.value = ""
                    _done.tryEmit("Conta criada. Bem-vindo, $first!")
                }
                .onFailure { _error.value = it.toAppError().message }
        }
    }

    private fun startCountdown() {
        countdown?.cancel()
        countdown = viewModelScope.launch {
            for (s in RESEND_SECONDS downTo 0) {
                _resendIn.value = s
                if (s > 0) delay(1_000)
            }
        }
    }

    private fun set(key: String, value: String) {
        saved[key] = value
        _error.value = null
    }

    private fun go(next: SignUpStep) {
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

    companion object {
        const val CODE_LENGTH = 6
        const val MIN_PASSWORD = 6
        const val RESEND_SECONDS = 30
        private const val KEY_STEP = "etapa"
        private const val KEY_CONTACT = "contato"
        private const val KEY_OTHER = "outro"
        private const val KEY_FIRST = "nome"
        private const val KEY_LAST = "sobrenome"
        private const val KEY_DEV = "codigo_teste"
    }
}
