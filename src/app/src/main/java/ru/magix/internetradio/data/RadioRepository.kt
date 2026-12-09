package ru.magix.internetradio.data

import android.content.Context
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import okhttp3.OkHttpClient
import okhttp3.Request
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.io.File
import java.util.concurrent.TimeUnit
import ru.magix.internetradio.data.db.*

class RadioRepository(context: Context) {
    private val cacheFile = File(context.cacheDir, "stations_ru.json")
    private val cacheTransportFile = File(context.cacheDir, "stations_ru_transport.txt")
    private val cacheSourceFile = File(context.cacheDir, "stations_ru_source.txt")
    private val importedFile = File(context.filesDir, "imported_stations.json")
    private val gson = Gson()
    private val database = RadioDatabase.get(context.applicationContext)
    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS).readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS).build()

    @Volatile var usedInsecureTransport: Boolean = false
        private set
    @Volatile var lastSource: String = "cache"
        private set

    private fun api(host: String, scheme: String): RadioApi = Retrofit.Builder()
        .baseUrl("$scheme://$host.api.radio-browser.info/")
        .client(client).addConverterFactory(GsonConverterFactory.create()).build()
        .create(RadioApi::class.java)

    suspend fun load(force: Boolean = false): List<RadioStation> {
        if (!force && cacheFile.exists() && System.currentTimeMillis() - cacheFile.lastModified() < 24 * 60 * 60 * 1000L) {
            runCatching { decode(cacheFile.readText()) }.getOrNull()?.let { if (it.isNotEmpty()) { usedInsecureTransport = cacheTransportFile.takeIf { f -> f.exists() }?.readText() == "http"; lastSource = cacheSourceFile.takeIf { f -> f.exists() }?.readText() ?: "cache"; return mergeImported(it) } }
        }
        var last: Exception? = null
        usedInsecureTransport = false
        // M3U is the preferred catalogue. Try each mirror with HTTPS, then explicit HTTP degradation.
        for (scheme in listOf("https", "http")) {
            for (host in listOf("de1", "nl1", "at1")) {
                try {
                    val url = "$scheme://$host.api.radio-browser.info/m3u/stations/bycountry/Russia"
                    val request = Request.Builder().url(url).header("User-Agent", "InternetRadio/0.2").build()
                    val body = client.newCall(request).execute().use { response ->
                        if (!response.isSuccessful) throw IllegalStateException("Каталог вернул HTTP ${response.code()}")
                        response.body()?.string() ?: ""
                    }
                    val parsed = M3uParser.parse(body)
                    if (parsed.isNotEmpty()) {
                        usedInsecureTransport = scheme == "http"; lastSource = "M3U/$host"
                        val combined = mergeImported(parsed)
                        save(combined); return combined
                    }
                    throw IllegalStateException("Плейлист не содержит доступных станций")
                } catch (e: Exception) { last = e }
            }
        }
        // JSON fallback retains richer Radio Browser metadata.
        for (scheme in listOf("https", "http")) {
            for (host in listOf("de1", "nl1", "at1")) {
                try {
                    val result = api(host, scheme).stations()
                        .filter { it.streamUrl.startsWith("http://", true) || it.streamUrl.startsWith("https://", true) }
                        .distinctBy { it.streamUrl.lowercase() }
                    if (result.isNotEmpty()) {
                        usedInsecureTransport = scheme == "http"; lastSource = "JSON/$host"
                        val combined = mergeImported(result)
                        save(combined); return combined
                    }
                } catch (e: Exception) { last = e }
            }
        }
        if (cacheFile.exists()) runCatching { decode(cacheFile.readText()) }.getOrNull()?.let {
            if (it.isNotEmpty()) { usedInsecureTransport = cacheTransportFile.takeIf { f -> f.exists() }?.readText() == "http"; lastSource = "offline cache"; return mergeImported(it) }
        }
        throw last ?: IllegalStateException("Список станций недоступен")
    }

    fun importM3u(text: String): List<RadioStation> {
        val parsed = M3uParser.parse(text)
        if (parsed.isNotEmpty()) {
            val previous = runCatching { decode(importedFile.readText()) }.getOrDefault(emptyList())
            val combined = (previous + parsed).distinctBy { it.streamUrl.lowercase() }
            runCatching { importedFile.writeText(gson.toJson(combined)) }
        }
        return parsed
    }

    private fun mergeImported(stations: List<RadioStation>): List<RadioStation> {
        val imported = runCatching { if (importedFile.exists()) decode(importedFile.readText()) else emptyList() }.getOrDefault(emptyList())
        return (imported + stations).distinctBy { it.streamUrl.lowercase() }
    }

    suspend fun persistStations(stations: List<RadioStation>) {
        database.dao().putStations(stations.map { StationRow(it.stationuuid, it.name, it.streamUrl, it.favicon, it.tags, it.codec, it.bitrate, it.country, it.clickcount, it.groupTitle) })
    }
    suspend fun addHistory(station: RadioStation) {
        database.dao().addHistory(HistoryRow(stationUuid = station.stationuuid, stationName = station.name, playedAt = System.currentTimeMillis()))
        database.dao().trimHistory()
    }
    suspend fun setFavorite(station: RadioStation, favorite: Boolean, group: String = "Избранное") {
        if (favorite) { database.dao().createGroup(StationGroupRow(group)); database.dao().addFavorite(FavoriteRow(station.stationuuid, group)) }
        else database.dao().removeFavorite(station.stationuuid)
    }
    suspend fun recentStations(): List<RadioStation> = database.dao().recentStations().map {
        RadioStation(it.stationUuid, it.name, it.streamUrl, it.streamUrl, it.favicon, it.tags, it.bitrate, it.codec, it.country, groupTitle = it.groupTitle, clickcount = it.clickCount)
    }
    suspend fun favoriteGroups(): List<String> = database.dao().groups().map { it.groupName }
    suspend fun favoriteStations(): List<Pair<RadioStation, String>> = database.dao().favoriteStations().map { row ->
        val station = row.station
        RadioStation(station.stationUuid, station.name, station.streamUrl, station.streamUrl, station.favicon, station.tags, station.bitrate, station.codec, station.country, groupTitle = station.groupTitle, clickcount = station.clickCount) to row.favoriteGroup
    }
    suspend fun favoriteIds(): Set<String> = database.dao().favorites().map { it.stationUuid }.toSet()
    suspend fun saveSetting(key: String, value: String) = database.dao().putSetting(SettingRow(key, value))

    private fun save(stations: List<RadioStation>) {
        cacheFile.writeText(gson.toJson(stations))
        cacheTransportFile.writeText(if (usedInsecureTransport) "http" else "https")
        cacheSourceFile.writeText(lastSource)
    }

    private fun decode(json: String): List<RadioStation> = gson.fromJson(json, object : TypeToken<List<RadioStation>>() {}.type)
}
