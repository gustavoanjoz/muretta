package com.zereboco.app.ui.address

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.AddressRepository
import com.zereboco.app.core.model.Address
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class AddressListViewModel @Inject constructor(private val repository: AddressRepository) : ViewModel() {
    /** null = lendo o banco (não pisca "nenhum endereço" antes da lista aparecer). */
    val addresses: StateFlow<List<Address>?> = repository.addresses.map<List<Address>, List<Address>?> { it }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val selectedId: StateFlow<String?> = repository.selected.map { it?.id }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), repository.selected.value?.id)

    fun select(address: Address) {
        viewModelScope.launch { repository.select(address.id) }
    }

    fun delete(address: Address) {
        viewModelScope.launch { repository.delete(address) }
    }
}
