package ru.magix.internetradio.data

import com.google.gson.annotations.SerializedName

data class RadioStation(
    val stationuuid: String = "",
    val name: String = "Без названия",
    @SerializedName("url_resolved") val urlResolved: String? = null,
    val url: String? = null,
    val favicon: String? = null,
    val tags: String? = null,
    val bitrate: Int = 0,
    val codec: String? = null,
    val country: String? = null,
    @SerializedName("tvg-id") val tvgId: String? = null,
    @SerializedName("group-title") val groupTitle: String? = null,
    val duration: Int = -1,
    val clickcount: Long = 0L
) {
    val streamUrl: String get() = urlResolved?.takeIf { it.isNotBlank() } ?: url.orEmpty()
}
