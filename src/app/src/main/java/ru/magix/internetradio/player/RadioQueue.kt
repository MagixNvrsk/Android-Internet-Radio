package ru.magix.internetradio.player

import android.content.Context
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import ru.magix.internetradio.data.RadioStation

object RadioQueue {
    private val gson = Gson()
    private const val PREFS = "radio_queue"
    fun setStations(context: Context, stations: List<RadioStation>) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("stations", gson.toJson(stations)).apply()
    }
    fun setCurrent(context: Context, station: RadioStation) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("current", station.stationuuid).apply()
    }
    fun last(context: Context): RadioStation? {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val json = prefs.getString("stations", "[]") ?: "[]"
        val list: List<RadioStation> = runCatching { gson.fromJson<List<RadioStation>>(json, object : TypeToken<List<RadioStation>>() {}.type) }.getOrDefault(emptyList())
        val current = prefs.getString("current", "")
        return list.firstOrNull { it.stationuuid == current }
    }
    fun current(context: Context): RadioStation? {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val json = prefs.getString("stations", "[]") ?: "[]"
        val list: List<RadioStation> = runCatching { gson.fromJson<List<RadioStation>>(json, object : TypeToken<List<RadioStation>>() {}.type) }.getOrDefault(emptyList())
        val current = prefs.getString("current", "")
        return list.firstOrNull { it.stationuuid == current } ?: list.firstOrNull()
    }
    fun next(context: Context): RadioStation? = move(context, 1)
    fun previous(context: Context): RadioStation? = move(context, -1)
    private fun move(context: Context, delta: Int): RadioStation? {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val json = prefs.getString("stations", "[]") ?: "[]"
        val list: List<RadioStation> = runCatching { gson.fromJson<List<RadioStation>>(json, object : TypeToken<List<RadioStation>>() {}.type) }.getOrDefault(emptyList())
        if (list.isEmpty()) return null
        val current = prefs.getString("current", "")
        val index = list.indexOfFirst { it.stationuuid == current }
        val nextIndex = if (index < 0) 0 else (index + delta + list.size) % list.size
        val station = list[nextIndex]
        setCurrent(context, station)
        return station
    }
}
