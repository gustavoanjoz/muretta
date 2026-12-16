package com.zereboco.app.ui.account

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.AccountRepository
import com.zereboco.app.core.model.Contact
import com.zereboco.app.core.network.toAppError
import com.zereboco.app.core.util.Masks
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

/** "Seus dados": nome e celular (o e-mail é a identidade da conta e não muda por aqui). */
@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val saved: SavedStateHandle,
    private val account: AccountRepository,
) : ViewModel() {
    private val user = account.session.value?.user

    val email: String? = user?.email
    val name: StateFlow<String> = saved.getStateFlow(KEY_NAME, user?.name.orEmpty())
    val phone: StateFlow<String> = saved.getStateFlow(KEY_PHONE, user?.phone?.let(Masks::phone).orEmpty())

    private val _saving = MutableStateFlow(false)
    val saving: StateFlow<Boolean> = _saving.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    private val _saved = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
    val savedEvent: SharedFlow<Unit> = _saved.asSharedFlow()

    fun setName(value: String) { saved[KEY_NAME] = value.take(100); _error.value = null }
    fun setPhone(value: String) { saved[KEY_PHONE] = value; _error.value = null }

    fun canSave(name: String, phone: String): Boolean =
        name.trim().contains(' ') && (phone.isBlank() || Contact.parse(phone) is Contact.Phone)

    fun save() {
        if (_saving.value) return
        val cleanName = name.value.trim().replace(Regex("\\s+"), " ")
        if (!cleanName.contains(' ')) {
            _error.value = "Digite nome e sobrenome."
            return
        }
        val digits = Masks.phoneDigits(phone.value).takeIf { it.isNotEmpty() }
        if (digits != null && digits.length !in 10..11) {
            _error.value = "Celular inválido. Use DDD + número."
            return
        }
        _saving.value = true
        viewModelScope.launch {
            account.updateProfile(cleanName, digits)
                .onSuccess { _saved.tryEmit(Unit) }
                .onFailure { _error.value = it.toAppError().message }
            _saving.value = false
        }
    }

    private companion object {
        const val KEY_NAME = "nome"
        const val KEY_PHONE = "celular"
    }
}
