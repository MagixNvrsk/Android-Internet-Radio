package ru.magix.internetradio

import android.content.Context
import ru.magix.internetradio.data.RadioRepository

object ServiceLocator {
    @Volatile private var repository: RadioRepository? = null
    fun repository(context: Context): RadioRepository = repository ?: synchronized(this) {
        repository ?: RadioRepository(context.applicationContext).also { repository = it }
    }
}
