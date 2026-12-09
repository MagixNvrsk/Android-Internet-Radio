package ru.magix.internetradio.player

import android.app.*
import android.content.ContentValues
import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.IBinder
import android.provider.MediaStore
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

/** Saves the original compressed radio stream (no re-encoding). */
class RadioRecordingService : Service() {
    companion object {
        const val ACTION_START = "ru.magix.internetradio.RECORD_START"
        const val ACTION_STOP = "ru.magix.internetradio.RECORD_STOP"
        const val EXTRA_URL = "record_url"
        const val EXTRA_NAME = "record_name"
        const val EXTRA_CODEC = "record_codec"
        const val ACTION_STATE = "ru.magix.internetradio.RECORD_STATE"
        const val EXTRA_ACTIVE = "record_active"
        const val EXTRA_ERROR = "record_error"
        private const val CHANNEL = "radio_recording"
        private const val NOTIFICATION_ID = 52
    }
    private val client = OkHttpClient.Builder().connectTimeout(15, TimeUnit.SECONDS).readTimeout(0, TimeUnit.MILLISECONDS).build()
    @Volatile private var call: okhttp3.Call? = null
    @Volatile private var worker: Thread? = null
    private val stopping = AtomicBoolean(false)

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> stopRecording()
            ACTION_START -> {
                val url = intent.getStringExtra(EXTRA_URL).orEmpty()
                val name = intent.getStringExtra(EXTRA_NAME).orEmpty()
                val codec = intent.getStringExtra(EXTRA_CODEC).orEmpty()
                if (url.isNotBlank() && worker == null) startRecording(url, name, codec)
            }
        }
        return START_NOT_STICKY
    }

    private fun startRecording(url: String, name: String, codec: String) {
        stopping.set(false)
        createChannel()
        val foregroundNotification = notification(name, true)
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION_ID, foregroundNotification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        else startForeground(NOTIFICATION_ID, foregroundNotification)
        sendBroadcast(Intent(ACTION_STATE).putExtra(EXTRA_ACTIVE, true))
        val recordingThread = Thread {
            var output: java.io.OutputStream? = null
            var pendingUri: Uri? = null
            var legacyFile: File? = null
            var failed = false
            val extension = if (codec.contains("AAC", true)) "aac" else "mp3"
            val mime = if (extension == "aac") "audio/aac" else "audio/mpeg"
            try {
                val request = Request.Builder().url(url).header("Icy-MetaData", "0").build()
                val activeCall = client.newCall(request); call = activeCall
                activeCall.execute().use { response ->
                    if (!response.isSuccessful) throw IllegalStateException("HTTP ${response.code()}")
                    val body = response.body() ?: throw IllegalStateException("Пустой аудиопоток")
                    if (Build.VERSION.SDK_INT >= 29) {
                        val values = ContentValues().apply {
                            put(MediaStore.Audio.Media.DISPLAY_NAME, safeName(name) + "." + extension)
                            put(MediaStore.Audio.Media.MIME_TYPE, mime)
                            put(MediaStore.Audio.Media.RELATIVE_PATH, Environment.DIRECTORY_MUSIC + "/InternetRadio")
                            put(MediaStore.Audio.Media.IS_PENDING, 1)
                        }
                        pendingUri = contentResolver.insert(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, values)
                            ?: throw IllegalStateException("Не удалось создать файл записи")
                        output = contentResolver.openOutputStream(pendingUri!!)
                            ?: throw IllegalStateException("Не удалось открыть файл записи")
                    } else {
                        val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC), "InternetRadio")
                        if (!dir.exists() && !dir.mkdirs()) throw IllegalStateException("Не удалось создать папку Music/InternetRadio")
                        legacyFile = File(dir, safeName(name) + "_" + System.currentTimeMillis() + "." + extension)
                        output = FileOutputStream(legacyFile!!)
                    }
                    val input = body.byteStream(); val buffer = ByteArray(16 * 1024)
                    while (!stopping.get()) {
                        val count = input.read(buffer)
                        if (count < 0) break
                        output?.write(buffer, 0, count)
                    }
                    output?.flush()
                    output?.close(); output = null
                }
                if (Build.VERSION.SDK_INT >= 29 && pendingUri != null) {
                    val values = ContentValues().apply { put(MediaStore.Audio.Media.IS_PENDING, 0) }
                    contentResolver.update(pendingUri!!, values, null, null)
                } else if (legacyFile != null) {
                    MediaScannerConnection.scanFile(this, arrayOf(legacyFile!!.absolutePath), arrayOf(mime), null)
                }
            } catch (_: Exception) {
                failed = true
                pendingUri?.let { runCatching { contentResolver.delete(it, null, null) } }
                legacyFile?.delete()
            } finally {
                runCatching { output?.close() }
                call = null; worker = null
                sendBroadcast(Intent(ACTION_STATE).putExtra(EXTRA_ACTIVE, false).putExtra(EXTRA_ERROR, failed))
                stopForeground(true); stopSelf()
            }
        }.apply { this.name = "RadioStreamRecorder" }
        worker = recordingThread
        recordingThread.start()
    }

    private fun stopRecording() { stopping.set(true); call?.cancel(); worker?.interrupt() }
    private fun safeName(value: String): String = value.replace(Regex("[^\\p{L}\\p{N} _.-]"), "_").trim().take(70).ifBlank { "InternetRadio" }
    private fun notification(name: String, recording: Boolean): android.app.Notification {
        val stop = PendingIntent.getService(this, 22, Intent(this, RadioRecordingService::class.java).setAction(ACTION_STOP), PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
        return NotificationCompat.Builder(this, CHANNEL).setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentTitle(name).setContentText(if (recording) getString(ru.magix.internetradio.R.string.recording) else getString(ru.magix.internetradio.R.string.recording_stopped))
            .setOngoing(recording).addAction(android.R.drawable.ic_menu_close_clear_cancel, getString(ru.magix.internetradio.R.string.record_stop), stop).build()
    }
    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val channel = NotificationChannel(CHANNEL, getString(ru.magix.internetradio.R.string.recording_channel), NotificationManager.IMPORTANCE_LOW)
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(channel)
        }
    }
    override fun onDestroy() { stopRecording(); super.onDestroy() }
    override fun onBind(intent: Intent?): IBinder? = null
}
