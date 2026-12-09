package ru.magix.internetradio.data

import retrofit2.http.GET
import retrofit2.http.Query

interface RadioApi {
    @GET("json/stations/search")
    suspend fun stations(
        @Query("country") country: String = "Russia",
        @Query("order") order: String = "clickcount",
        @Query("reverse") reverse: Boolean = true,
        @Query("hidebroken") hideBroken: Boolean = true,
        @Query("limit") limit: Int = 500
    ): List<RadioStation>
}
