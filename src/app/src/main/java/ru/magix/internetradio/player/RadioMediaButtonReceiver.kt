package ru.magix.internetradio.player

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.view.KeyEvent

class RadioMediaButtonReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val event = intent.getParcelableExtra<KeyEvent>(Intent.EXTRA_KEY_EVENT) ?: return
        if (event.action != KeyEvent.ACTION_DOWN) return
        val action = when (event.keyCode) {
            KeyEvent.KEYCODE_MEDIA_PLAY, KeyEvent.KEYCODE_HEADSETHOOK -> RadioPlayerService.ACTION_PLAY
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> if (RadioPlayerService.isPlaying) RadioPlayerService.ACTION_PAUSE else RadioPlayerService.ACTION_PLAY
            KeyEvent.KEYCODE_MEDIA_PAUSE -> RadioPlayerService.ACTION_PAUSE
            KeyEvent.KEYCODE_MEDIA_STOP -> RadioPlayerService.ACTION_STOP
            KeyEvent.KEYCODE_MEDIA_NEXT -> RadioPlayerService.ACTION_NEXT
            KeyEvent.KEYCODE_MEDIA_PREVIOUS -> RadioPlayerService.ACTION_PREVIOUS
            else -> return
        }
        val serviceIntent = Intent(context, RadioPlayerService::class.java).setAction(action)
        if (android.os.Build.VERSION.SDK_INT >= 26 && action != RadioPlayerService.ACTION_PAUSE && action != RadioPlayerService.ACTION_STOP) androidx.core.content.ContextCompat.startForegroundService(context, serviceIntent)
        else context.startService(serviceIntent)
    }
}
