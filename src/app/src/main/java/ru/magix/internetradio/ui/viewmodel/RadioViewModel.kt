package ru.magix.internetradio.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import ru.magix.internetradio.ServiceLocator
import ru.magix.internetradio.data.RadioStation

data class CatalogState(
    val stations: List<RadioStation> = emptyList(),
    val loading: Boolean = false,
    val insecureTransport: Boolean = false,
    val source: String = "",
    val error: String? = null
)

class RadioViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = ServiceLocator.repository(application)
    private val mutableState = MutableStateFlow(CatalogState())
    val state: StateFlow<CatalogState> = mutableState.asStateFlow()

    fun load(force: Boolean) {
        viewModelScope.launch {
            mutableState.value = mutableState.value.copy(loading = true, error = null)
            try {
                val stations = withContext(Dispatchers.IO) { repository.load(force).also { repository.persistStations(it) } }
                mutableState.value = CatalogState(stations, false, repository.usedInsecureTransport, repository.lastSource, null)
            } catch (_: Exception) {
                mutableState.value = mutableState.value.copy(loading = false, error = "network")
            }
        }
    }
}
