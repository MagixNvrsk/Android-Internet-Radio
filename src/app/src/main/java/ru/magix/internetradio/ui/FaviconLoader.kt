package ru.magix.internetradio.ui

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.LruCache
import android.widget.ImageView
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.concurrent.Executors

object FaviconLoader {
    private val cache = object : LruCache<String, Bitmap>(4 * 1024 * 1024) { override fun sizeOf(key: String, value: Bitmap) = value.byteCount }
    private val client = OkHttpClient()
    private val executor = Executors.newFixedThreadPool(3)
    fun load(url: String?, image: ImageView) {
        image.setImageResource(android.R.drawable.ic_media_play)
        if (url.isNullOrBlank()) return
        cache.get(url)?.let { image.setImageBitmap(it); return }
        image.tag = url
        executor.execute {
            val bitmap = runCatching {
                client.newCall(Request.Builder().url(url).build()).execute().use { response ->
                    if (!response.isSuccessful) null else response.body()?.byteStream()?.use { BitmapFactory.decodeStream(it) }
                }
            }.getOrNull()
            if (bitmap != null) {
                cache.put(url, bitmap)
                image.post { if (image.tag == url) image.setImageBitmap(bitmap) }
            }
        }
    }
}
