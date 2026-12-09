package ru.magix.internetradio.player

import android.app.*
import android.content.*
import android.media.AudioManager
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.MediaPlayer
import android.media.audiofx.Equalizer
import android.media.audiofx.LoudnessEnhancer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.Handler
import android.os.Looper
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import android.support.v4.media.MediaMetadataCompat
import androidx.core.app.NotificationCompat
import ru.magix.internetradio.R
import ru.magix.internetradio.data.RadioStation
import ru.magix.internetradio.widget.RadioWidgetProvider
import kotlinx.coroutines.*
import kotlin.math.min

class RadioPlayerService : Service(), AudioManager.OnAudioFocusChangeListener {
    companion object {
        const val ACTION_PLAY = "ru.magix.internetradio.PLAY"
        const val ACTION_PAUSE = "ru.magix.internetradio.PAUSE"
        const val ACTION_STOP = "ru.magix.internetradio.STOP"
        const val ACTION_NEXT = "ru.magix.internetradio.NEXT"
        const val ACTION_PREVIOUS = "ru.magix.internetradio.PREVIOUS"
        const val ACTION_ERROR = "ru.magix.internetradio.PLAYBACK_ERROR"
        const val ACTION_SLEEP_TIMER = "ru.magix.internetradio.SLEEP_TIMER"
        const val ACTION_EQUALIZER = "ru.magix.internetradio.EQUALIZER"
        const val ACTION_BOOST = "ru.magix.internetradio.BOOST"
        const val EXTRA_SLEEP_MINUTES = "sleep_minutes"
        const val EXTRA_EQ_PRESET = "eq_preset"
        const val EXTRA_BOOST = "boost_enabled"
        const val EXTRA_URL = "stream_url"
        const val EXTRA_NAME = "station_name"
        const val CHANNEL_ID = "radio_playback"
        const val NOTIFICATION_ID = 41
        const val ACTION_SESSION = "ru.magix.internetradio.AUDIO_SESSION"
        const val ACTION_BUFFERING = "ru.magix.internetradio.BUFFERING"
        const val EXTRA_SESSION_ID = "audio_session_id"
        const val EXTRA_BUFFERING = "buffering"
        @Volatile var isRunning: Boolean = false
            private set
        @Volatile var isPlaying: Boolean = false
            private set
    }
    private var player: MediaPlayer? = null
    private var currentUrl = ""
    private var stationName = "Internet Radio"
    private var retries = 0
    private var pausedByFocus = false
    private var userPaused = false
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var audioManager: AudioManager
    private var wakeLock: PowerManager.WakeLock? = null
    private val wakeLockHandler = Handler(Looper.getMainLooper())
    private val wakeLockTimeout = Runnable { releaseBufferWakeLock() }
    private lateinit var mediaSession: MediaSessionCompat
    private var sleepJob: Job? = null
    private var equalizer: Equalizer? = null
    private var loudnessEnhancer: Any? = null
    private var selectedEqPreset: Short = 0
    private var boostEnabled = false
    private var focusRequest: Any? = null
    private val noisyReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) { pausePlayback() }
    }

    override fun onCreate() {
        super.onCreate()
        isRunning = true
        audioManager = getSystemService(AUDIO_SERVICE) as AudioManager
        val savedSettings = getSharedPreferences("radio_settings", MODE_PRIVATE)
        selectedEqPreset = savedSettings.getInt("eq_preset", 0).toShort()
        boostEnabled = savedSettings.getBoolean("boost", false)
        createChannel()
        mediaSession = MediaSessionCompat(this, "InternetRadioSession").apply {
            setFlags(MediaSessionCompat.FLAG_HANDLES_MEDIA_BUTTONS or MediaSessionCompat.FLAG_HANDLES_TRANSPORT_CONTROLS)
            val mediaButtonIntent = Intent(Intent.ACTION_MEDIA_BUTTON).setClass(this@RadioPlayerService, RadioMediaButtonReceiver::class.java)
            val mediaButtonFlags = PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
            setMediaButtonReceiver(PendingIntent.getBroadcast(this@RadioPlayerService, 7, mediaButtonIntent, mediaButtonFlags))
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() { if (currentUrl.isNotBlank()) startPlayback() }
                override fun onPause() { pausePlayback() }
                override fun onStop() { stopPlayback() }
                override fun onSkipToNext() { playQueued(RadioQueue.next(this@RadioPlayerService)) }
                override fun onSkipToPrevious() { playQueued(RadioQueue.previous(this@RadioPlayerService)) }
            })
            isActive = true
        }
        registerReceiver(noisyReceiver, IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY))
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PAUSE -> if (player != null || currentUrl.isNotBlank()) pausePlayback() else stopSelf()
            ACTION_STOP -> stopPlayback()
            ACTION_NEXT -> playQueued(RadioQueue.next(this))
            ACTION_PREVIOUS -> playQueued(RadioQueue.previous(this))
            ACTION_SLEEP_TIMER -> setSleepTimer(intent.getIntExtra(EXTRA_SLEEP_MINUTES, 0))
            ACTION_EQUALIZER -> { selectedEqPreset = intent.getIntExtra(EXTRA_EQ_PRESET, 0).toShort(); applyEqualizer() }
            ACTION_BOOST -> { boostEnabled = intent.getBooleanExtra(EXTRA_BOOST, false); applyBoost() }
            ACTION_PLAY -> {
                val url = intent.getStringExtra(EXTRA_URL).orEmpty()
                val name = intent.getStringExtra(EXTRA_NAME).orEmpty()
                if (url.isNotBlank()) { currentUrl = url; stationName = name; retries = 0; startPlayback() }
                else if (currentUrl.isNotBlank()) startPlayback()
                else {
                    val station = RadioQueue.current(this)
                    if (station != null) { currentUrl = station.streamUrl; stationName = station.name; startPlayback() } else stopSelf()
                }
            }
        }
        return START_NOT_STICKY
    }

    private fun playQueued(station: RadioStation?) {
        if (station != null) { currentUrl = station.streamUrl; stationName = station.name; retries = 0; startPlayback() }
        else stopSelf()
    }

    private fun startPlayback() {
        userPaused = false
        startForeground(NOTIFICATION_ID, notification(true))
        val focus = if (Build.VERSION.SDK_INT >= 26) {
            val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                .setOnAudioFocusChangeListener(this).build()
            focusRequest = request
            audioManager.requestAudioFocus(request)
        } else audioManager.requestAudioFocus(this, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN)
        if (focus != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) { sendBroadcast(Intent(ACTION_ERROR)); updateNotification(false); stopForeground(false); stopSelf(); return }
        releaseEffects()
        releasePlayer()
        val mp = MediaPlayer()
        player = mp
        sendBroadcast(Intent(ACTION_BUFFERING).putExtra(EXTRA_BUFFERING, true))
        acquireBufferWakeLock()
        try {
            mp.setOnPreparedListener {
                releaseBufferWakeLock()
                try { it.start() } catch (_: Exception) { reconnect(); return@setOnPreparedListener }
                isPlaying = true; attachAudioEffects(it.audioSessionId); updateNotification(true); updateSession(true); RadioWidgetProvider.update(this@RadioPlayerService, stationName, true)
                scope.launch { delay(60_000L); if (player === it && it.isPlaying) retries = 0 }
                sendBroadcast(Intent(ACTION_BUFFERING).putExtra(EXTRA_BUFFERING, false))
                sendBroadcast(Intent(ACTION_SESSION).putExtra(EXTRA_SESSION_ID, it.audioSessionId))
            }
            mp.setOnErrorListener { _, _, _ -> reconnect(); true }
            mp.setOnCompletionListener { reconnect() }
            mp.setOnInfoListener { _, what, _ ->
                if (what == MediaPlayer.MEDIA_INFO_BUFFERING_START) { acquireBufferWakeLock(); sendBroadcast(Intent(ACTION_BUFFERING).putExtra(EXTRA_BUFFERING, true)) }
                else if (what == MediaPlayer.MEDIA_INFO_BUFFERING_END) { releaseBufferWakeLock(); sendBroadcast(Intent(ACTION_BUFFERING).putExtra(EXTRA_BUFFERING, false)) }
                false
            }
            mp.setDataSource(currentUrl)
            mp.prepareAsync()
            updateNotification(true)
        } catch (_: Exception) { reconnect() }
    }

    private fun reconnect() {
        isPlaying = false
        releaseEffects()
        sendBroadcast(Intent(ACTION_BUFFERING).putExtra(EXTRA_BUFFERING, false))
        releaseBufferWakeLock()
        releasePlayer()
        if (userPaused) return
        if (retries >= 5) { updateNotification(false); stopForeground(false); sendBroadcast(Intent(ACTION_ERROR)); stopSelf(); return }
        val delayMs = min(30_000L, 1_000L shl retries)
        retries++
        scope.launch { delay(delayMs); if (currentUrl.isNotBlank() && !userPaused) startPlayback() }
    }

    private fun pausePlayback(abandonFocus: Boolean = true) {
        userPaused = true
        isPlaying = false
        if (player?.isPlaying == true) runCatching { player?.pause() }
        releaseBufferWakeLock()
        if (abandonFocus) { pausedByFocus = false; abandonAudioFocus() }
        updateNotification(false); updateSession(false); RadioWidgetProvider.update(this, stationName, false)
    }
    private fun abandonAudioFocus() {
        if (Build.VERSION.SDK_INT >= 26 && focusRequest != null) runCatching { audioManager.abandonAudioFocusRequest(focusRequest as AudioFocusRequest) }
        else runCatching { audioManager.abandonAudioFocus(this) }
    }
    private fun stopPlayback() {
        currentUrl = ""; isPlaying = false; sleepJob?.cancel(); releaseBufferWakeLock(); releaseEffects(); releasePlayer(); updateSession(false); RadioWidgetProvider.update(this, stationName, false); stopForeground(true)
        abandonAudioFocus()
        stopSelf()
    }
    private fun releasePlayer() { runCatching { player?.reset(); player?.release() }; player = null }
    private fun setSleepTimer(minutes: Int) {
        sleepJob?.cancel()
        runCatching { player?.setVolume(1f, 1f) }
        if (minutes <= 0) return
        sleepJob = scope.launch {
            val total = minutes * 60_000L
            if (total > 30_000L) delay(total - 30_000L)
            val steps = 100
            for (step in 1..steps) {
                val volume = 1f - step / steps.toFloat()
                runCatching { player?.setVolume(volume, volume) }
                delay(300L)
            }
            stopPlayback()
        }
    }
    private fun attachAudioEffects(sessionId: Int) {
        releaseEffects()
        try { equalizer = Equalizer(0, sessionId).apply { enabled = true; if (numberOfPresets > 0) usePreset(selectedEqPreset.coerceIn(0, (numberOfPresets - 1).toShort())) } } catch (_: Exception) { equalizer = null }
        applyBoost()
    }
    private fun applyEqualizer() {
        try { equalizer?.let { if (it.numberOfPresets > 0) it.usePreset(selectedEqPreset.coerceIn(0, (it.numberOfPresets - 1).toShort())) } } catch (_: Exception) { }
    }
    private fun applyBoost() {
        if (Build.VERSION.SDK_INT < 19) return
        try {
            if (!boostEnabled) { (loudnessEnhancer as? LoudnessEnhancer)?.release(); loudnessEnhancer = null; return }
            val session = player?.audioSessionId ?: return
            var enhancer = loudnessEnhancer as? LoudnessEnhancer
            if (enhancer == null) { enhancer = LoudnessEnhancer(session); loudnessEnhancer = enhancer }
            enhancer.setTargetGain(500)
            enhancer.enabled = true
        } catch (_: Exception) { }
    }
    private fun releaseEffects() {
        runCatching { equalizer?.enabled = false; equalizer?.release() }; equalizer = null
        runCatching { (loudnessEnhancer as? LoudnessEnhancer)?.let { it.enabled = false; it.release() } }; loudnessEnhancer = null
    }
    private fun updateNotification(playing: Boolean) { val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager; nm.notify(NOTIFICATION_ID, notification(playing)) }

    private fun notification(playing: Boolean): android.app.Notification {
        val playPauseIntent = Intent(this, RadioPlayerService::class.java).setAction(if (playing) ACTION_PAUSE else ACTION_PLAY)
        val pause = if (!playing && Build.VERSION.SDK_INT >= 26) PendingIntent.getForegroundService(this, 2, playPauseIntent, pendingFlags()) else PendingIntent.getService(this, 2, playPauseIntent, pendingFlags())
        val stop = PendingIntent.getService(this, 3, Intent(this, RadioPlayerService::class.java).setAction(ACTION_STOP), pendingFlags())
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(stationName)
            .setContentText(if (playing) getString(R.string.notification_playing) else getString(R.string.pause))
            .setOngoing(playing).setOnlyAlertOnce(true)
            .addAction(if (playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play, if (playing) getString(R.string.pause) else getString(R.string.resume), pause)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, getString(R.string.stop), stop)
        if (Build.VERSION.SDK_INT >= 21) builder.setStyle(androidx.media.app.NotificationCompat.MediaStyle().setMediaSession(mediaSession.sessionToken).setShowActionsInCompactView(0, 1))
        return builder.build()
    }
    private fun pendingFlags(): Int = if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE else PendingIntent.FLAG_UPDATE_CURRENT
    private fun createChannel() { if (Build.VERSION.SDK_INT >= 26) { val channel = NotificationChannel(CHANNEL_ID, getString(R.string.playback_channel), NotificationManager.IMPORTANCE_LOW); (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(channel) } }
    override fun onAudioFocusChange(focusChange: Int) {
        when (focusChange) {
            AudioManager.AUDIOFOCUS_LOSS -> { pausedByFocus = false; pausePlayback(false) }
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> { pausedByFocus = true; pausePlayback(false) }
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> runCatching { player?.setVolume(0.18f, 0.18f) }
            AudioManager.AUDIOFOCUS_GAIN -> { runCatching { player?.setVolume(1f, 1f) }; if (pausedByFocus) { pausedByFocus = false; startPlayback() } }
        }
    }
    private fun acquireBufferWakeLock() {
        try {
            val pm = getSystemService(POWER_SERVICE) as PowerManager
            if (wakeLock == null) wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "InternetRadio:Buffering")
            if (wakeLock?.isHeld != true) wakeLock?.acquire()
            wakeLockHandler.removeCallbacks(wakeLockTimeout)
            wakeLockHandler.postDelayed(wakeLockTimeout, 60_000L)
        } catch (_: Exception) { }
    }
    private fun releaseBufferWakeLock() {
        wakeLockHandler.removeCallbacks(wakeLockTimeout)
        try { if (wakeLock?.isHeld == true) wakeLock?.release() } catch (_: Exception) { }
    }
    private fun updateSession(playing: Boolean) {
        mediaSession.setMetadata(MediaMetadataCompat.Builder().putString(MediaMetadataCompat.METADATA_KEY_TITLE, stationName).putString(MediaMetadataCompat.METADATA_KEY_ARTIST, "Internet Radio").build())
        mediaSession.setPlaybackState(PlaybackStateCompat.Builder().setActions(PlaybackStateCompat.ACTION_PLAY or PlaybackStateCompat.ACTION_PAUSE or PlaybackStateCompat.ACTION_STOP or PlaybackStateCompat.ACTION_SKIP_TO_NEXT or PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS).setState(if (playing) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED, 0L, 1f).build())
    }
    override fun onDestroy() {
        isRunning = false; isPlaying = false
        unregisterReceiver(noisyReceiver); releaseBufferWakeLock(); releaseEffects(); releasePlayer()
        abandonAudioFocus()
        mediaSession.isActive = false; mediaSession.release(); scope.cancel(); super.onDestroy()
    }
    override fun onBind(intent: Intent?): IBinder? = null
}
