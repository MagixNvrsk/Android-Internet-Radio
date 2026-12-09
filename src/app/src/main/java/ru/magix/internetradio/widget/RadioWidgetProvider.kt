package ru.magix.internetradio.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import ru.magix.internetradio.R
import ru.magix.internetradio.player.RadioPlayerService

class RadioWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { updateOne(context, manager, it, "Internet Radio", false) }
    }
    companion object {
        fun update(context: Context, title: String, playing: Boolean) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, RadioWidgetProvider::class.java))
            ids.forEach { updateOne(context, manager, it, title, playing) }
        }
        private fun updateOne(context: Context, manager: AppWidgetManager, id: Int, title: String, playing: Boolean) {
            val views = RemoteViews(context.packageName, R.layout.widget_radio)
            views.setTextViewText(R.id.widget_station, title)
            views.setTextViewText(R.id.widget_state, if (playing) context.getString(R.string.widget_playing) else context.getString(R.string.widget_paused))
            views.setOnClickPendingIntent(R.id.widget_play, serviceIntent(context, RadioPlayerService.ACTION_PLAY, 1))
            views.setOnClickPendingIntent(R.id.widget_pause, serviceIntent(context, RadioPlayerService.ACTION_PAUSE, 2))
            views.setOnClickPendingIntent(R.id.widget_next, serviceIntent(context, RadioPlayerService.ACTION_NEXT, 3))
            manager.updateAppWidget(id, views)
        }
        private fun serviceIntent(context: Context, action: String, request: Int): PendingIntent {
            val intent = Intent(context, RadioPlayerService::class.java).setAction(action)
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or if (android.os.Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0
            return if (android.os.Build.VERSION.SDK_INT >= 26 && action != RadioPlayerService.ACTION_PAUSE && action != RadioPlayerService.ACTION_STOP)
                PendingIntent.getForegroundService(context, request, intent, flags)
            else PendingIntent.getService(context, request, intent, flags)
        }
    }
}
