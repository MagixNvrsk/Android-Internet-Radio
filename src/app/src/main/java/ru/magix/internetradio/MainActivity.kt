package ru.magix.internetradio

import android.Manifest
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import ru.magix.internetradio.data.RadioStation
import ru.magix.internetradio.player.RadioPlayerService
import ru.magix.internetradio.player.RadioQueue
import ru.magix.internetradio.player.RadioRecordingService
import ru.magix.internetradio.ui.FaviconLoader
import ru.magix.internetradio.visualizer.SpectrumView
import ru.magix.internetradio.ui.viewmodel.RadioViewModel
import androidx.lifecycle.ViewModelProvider
import kotlinx.coroutines.*
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var prefs: SharedPreferences
    private lateinit var viewModel: RadioViewModel
    private lateinit var swipe: SwipeRefreshLayout
    private lateinit var list: ListView
    private lateinit var search: EditText
    private lateinit var status: TextView
    private lateinit var adapter: StationAdapter
    private var allStations: List<RadioStation> = emptyList()
    private var visibleStations: List<RadioStation> = emptyList()
    private var selected: RadioStation? = null
    private var sortMode = 0
    private var activeGenre = "all"
    private val genreButtons = linkedMapOf<String, TextView>()
    private lateinit var featuredShelf: LinearLayout
    private lateinit var stationCount: TextView
    private var miniPlayer: LinearLayout? = null
    private var miniTitle: TextView? = null
    private var miniSubtitle: TextView? = null
    private var miniPlay: TextView? = null
    private var miniStation: RadioStation? = null
    private var miniIsPlaying = false
    private val importM3u = registerForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()) { uri -> handleImportedUri(uri) }
    private val importM3uLegacy = registerForActivityResult(androidx.activity.result.contract.ActivityResultContracts.GetContent()) { uri -> handleImportedUri(uri) }
    private fun handleImportedUri(uri: android.net.Uri?) {
        if (uri != null) scope.launch {
            val imported = withContext(Dispatchers.IO) {
                contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use {
                    ServiceLocator.repository(this@MainActivity).importM3u(it.readText())
                }.orEmpty()
            }
            if (imported.isNotEmpty()) {
                allStations = (imported + allStations).distinctBy { it.streamUrl.lowercase() }
                withContext(Dispatchers.IO) {
                    RadioQueue.setStations(this@MainActivity, allStations)
                    ServiceLocator.repository(this@MainActivity).persistStations(imported)
                }
                filter(search.text.toString())
                status.text = getString(R.string.import_success, imported.size)
            } else Toast.makeText(this@MainActivity, R.string.import_empty, Toast.LENGTH_LONG).show()
        }
    }
    private fun launchM3uImport() {
        if (Build.VERSION.SDK_INT >= 19) importM3u.launch(arrayOf("audio/x-mpegurl", "application/x-mpegURL", "audio/mpegurl", "text/plain", "*/*"))
        else importM3uLegacy.launch("*/*")
    }
    private val favorites = LinkedHashSet<String>()
    private var currentSpectrum: SpectrumView? = null
    private var visualizerDemoLabel: TextView? = null
    private var lastAudioSessionId: Int = 0
    private var pendingRecordStation: RadioStation? = null
    private var recordingActive = false
    private var autoConnected = false
    private var recordButton: Button? = null
    private val sessionReceiver = object : android.content.BroadcastReceiver() {
        override fun onReceive(context: android.content.Context?, intent: Intent?) {
            val id = intent?.getIntExtra(RadioPlayerService.EXTRA_SESSION_ID, 0) ?: 0
            if (id != 0) { lastAudioSessionId = id; currentSpectrum?.attach(id); visualizerDemoLabel?.text = if (currentSpectrum?.isDemo() == true) getString(R.string.demo) + " · " + getString(R.string.demo_reason) else "" }
            if (intent?.action == RadioPlayerService.ACTION_BUFFERING) {
                status.text = if (intent.getBooleanExtra(RadioPlayerService.EXTRA_BUFFERING, false)) getString(R.string.buffering) else ""
            }
            if (intent?.action == RadioPlayerService.ACTION_ERROR) status.text = getString(R.string.stream_error)
            if (intent?.action == RadioRecordingService.ACTION_STATE) {
                recordingActive = intent.getBooleanExtra(RadioRecordingService.EXTRA_ACTIVE, false)
                recordButton?.text = getString(if (recordingActive) R.string.record_stop else R.string.record_start)
                status.text = getString(if (recordingActive) R.string.recording else if (intent.getBooleanExtra(RadioRecordingService.EXTRA_ERROR, false)) R.string.recording_error else R.string.recording_stopped)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        prefs = getSharedPreferences("radio_settings", MODE_PRIVATE)
        applyTheme()
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 23) WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightStatusBars = !isNight()
        if (Build.VERSION.SDK_INT >= 26) { WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightNavigationBars = !isNight(); window.navigationBarColor = if (isNight()) Color.rgb(18, 19, 24) else Color.rgb(247, 248, 252) }
        if (Build.VERSION.SDK_INT >= 21) window.statusBarColor = if (isNight()) Color.rgb(18, 19, 24) else Color.rgb(247, 248, 252)
        viewModel = ViewModelProvider(this)[RadioViewModel::class.java]
        favorites.addAll(readStringSet("favorites"))
        buildUi()
        scope.launch { runCatching { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).favoriteIds() } }.getOrNull()?.let { favorites.clear(); favorites.addAll(it); adapter.notifyDataSetChanged() } }
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 78)
        }
        val filter = android.content.IntentFilter().apply { addAction(RadioPlayerService.ACTION_SESSION); addAction(RadioPlayerService.ACTION_BUFFERING); addAction(RadioPlayerService.ACTION_ERROR); addAction(RadioRecordingService.ACTION_STATE) }
        ContextCompat.registerReceiver(this, sessionReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
        scope.launch {
            viewModel.state.collect { state ->
                swipe.isRefreshing = state.loading
                if (state.stations.isNotEmpty()) {
                    allStations = state.stations
                    withContext(Dispatchers.IO) { RadioQueue.setStations(this@MainActivity, allStations) }
                    status.text = getString(R.string.catalog_loaded, allStations.size, state.source) + if (state.insecureTransport) " · " + getString(R.string.http_catalog_warning) else ""
                    filter(search.text.toString())
                    renderFeatured()
                    if (!autoConnected && prefs.getBoolean("autoconnect", false)) {
                        autoConnected = true
                        RadioQueue.last(this@MainActivity)?.let { startPlayer(it) }
                    }
                } else if (state.error != null) status.text = getString(R.string.network_error)
            }
        }
        loadStations(false)
    }


    private fun buildUi() {
        val dark = isNight()
        val bg = Color.parseColor(if (dark) "#0B0D11" else "#EFF2F6")
        val surface = Color.parseColor(if (dark) "#12161F" else "#FFFFFF")
        val accent = Color.parseColor(if (dark) "#F5A623" else "#D97706")
        val primaryText = Color.parseColor(if (dark) "#F3F5F8" else "#111622")
        val secondaryText = Color.parseColor(if (dark) "#A0AAB8" else "#4B5568")
        val muted = Color.parseColor(if (dark) "#687385" else "#7C8698")
        val line = Color.parseColor(if (dark) "#292F3A" else "#DCE2EA")
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(14), dp(10), dp(14), dp(5)); setBackgroundColor(bg) }

        val header = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        header.addView(TextView(this).apply {
            text = "◉"; textSize = 23f; gravity = Gravity.CENTER; setTextColor(accent)
            setBackgroundDrawable(rounded(surface, 13, line)); layoutParams = LinearLayout.LayoutParams(dp(42), dp(42))
        })
        val brand = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(10), 0, 0, 0) }
        brand.addView(TextView(this).apply { text = "Internet Radio"; textSize = 20f; setTextColor(primaryText); typeface = android.graphics.Typeface.DEFAULT_BOLD })
        brand.addView(TextView(this).apply { text = "HI-FI RADIO PLAYER"; textSize = 9f; if (Build.VERSION.SDK_INT >= 21) letterSpacing = 0.12f; setTextColor(muted); typeface = android.graphics.Typeface.DEFAULT_BOLD })
        header.addView(brand, LinearLayout.LayoutParams(0, -2, 1f))
        header.addView(TextView(this).apply {
            text = "+ M3U"; textSize = 12f; gravity = Gravity.CENTER; setTextColor(primaryText)
            setPadding(dp(12), dp(9), dp(12), dp(9)); setBackgroundDrawable(rounded(surface, 10, line))
            setOnClickListener { launchM3uImport() }
        })
        root.addView(header)

        val statusRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(2), dp(10), 0, dp(9)) }
        statusRow.addView(View(this).apply { setBackgroundDrawable(rounded(Color.parseColor("#2EE59D"), 50, Color.TRANSPARENT)); layoutParams = LinearLayout.LayoutParams(dp(7), dp(7)) })
        status = TextView(this).apply { text = getString(R.string.loading); textSize = 11f; setTextColor(secondaryText); setPadding(dp(7), 0, 0, 0) }
        statusRow.addView(status); root.addView(statusRow)

        search = EditText(this).apply {
            hint = getString(R.string.search_hint); setSingleLine(true); textSize = 14f
            setTextColor(primaryText); setHintTextColor(muted); setPadding(dp(14), 0, dp(12), 0)
            setBackgroundDrawable(rounded(surface, 14, line))
            addTextChangedListener(SimpleTextWatcher { filter(it) })
        }
        root.addView(search, LinearLayout.LayoutParams(-1, dp(46)).apply { bottomMargin = dp(8) })

        val genreScroll = HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false }
        val genreRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        listOf("all" to "Все", "pop" to "Поп", "rock" to "Рок", "jazz" to "Джаз", "electronic" to "Электроника", "classical" to "Классика", "retro" to "Ретро", "news" to "Новости").forEach { pair ->
            val chip = TextView(this).apply {
                text = pair.second; textSize = 12f; gravity = Gravity.CENTER; setPadding(dp(13), dp(8), dp(13), dp(8))
                setOnClickListener { activeGenre = pair.first; updateGenreChips(); filter(search.text.toString()) }
            }
            genreButtons[pair.first] = chip
            genreRow.addView(chip, LinearLayout.LayoutParams(-2, -2).apply { rightMargin = dp(7) })
        }
        genreScroll.addView(genreRow); root.addView(genreScroll, LinearLayout.LayoutParams(-1, dp(40)))
        updateGenreChips()

        root.addView(TextView(this).apply {
            text = "HI-FI ПОДБОРКА"; textSize = 10f; if (Build.VERSION.SDK_INT >= 21) letterSpacing = 0.1f; setTextColor(muted)
            typeface = android.graphics.Typeface.DEFAULT_BOLD; setPadding(dp(1), dp(7), 0, dp(6))
        })
        featuredShelf = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        root.addView(HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false; addView(featuredShelf) }, LinearLayout.LayoutParams(-1, dp(104)))
        renderFeatured()

        val sortRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(0, dp(8), 0, dp(7)) }
        stationCount = TextView(this).apply { text = "СТАНЦИИ"; textSize = 10f; if (Build.VERSION.SDK_INT >= 21) letterSpacing = 0.08f; setTextColor(muted); typeface = android.graphics.Typeface.DEFAULT_BOLD }
        sortRow.addView(stationCount, LinearLayout.LayoutParams(0, -2, 1f))
        listOf("Популярные", "А–Я", "Жанр").forEachIndexed { index, label ->
            sortRow.addView(TextView(this).apply {
                text = label; textSize = 10.5f; gravity = Gravity.CENTER; tag = index; setPadding(dp(8), dp(6), dp(8), dp(6))
                setOnClickListener { sortMode = index; updateSortButtons(sortRow); filter(search.text.toString()) }
            })
        }
        root.addView(sortRow); updateSortButtons(sortRow)

        swipe = SwipeRefreshLayout(this)
        list = ListView(this).apply {
            dividerHeight = dp(7); divider = android.graphics.drawable.ColorDrawable(Color.TRANSPARENT)
            setBackgroundColor(Color.TRANSPARENT); clipToPadding = false; setPadding(0, dp(2), 0, dp(5))
        }
        adapter = StationAdapter(); list.adapter = adapter
        swipe.addView(list); swipe.setColorSchemeColors(accent); swipe.setOnRefreshListener { loadStations(true) }
        root.addView(swipe, LinearLayout.LayoutParams(-1, 0, 1f))
        list.setOnItemClickListener { _, _, position, _ -> openStation(visibleStations[position]) }

        miniPlayer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(12), dp(8), dp(10), dp(8))
            setBackgroundDrawable(rounded(if (dark) Color.parseColor("#161C28") else Color.WHITE, 15, line))
            visibility = View.GONE; setOnClickListener { miniStation?.let { openStation(it) } }
        }
        miniPlayer!!.addView(TextView(this).apply { text = "♫"; textSize = 22f; gravity = Gravity.CENTER; setTextColor(accent); layoutParams = LinearLayout.LayoutParams(dp(34), dp(34)) })
        val miniInfo = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(10), 0, dp(6), 0) }
        miniTitle = TextView(this).apply { textSize = 13f; setTextColor(primaryText); typeface = android.graphics.Typeface.DEFAULT_BOLD; maxLines = 1 }
        miniSubtitle = TextView(this).apply { textSize = 10f; setTextColor(muted); maxLines = 1 }
        miniInfo.addView(miniTitle); miniInfo.addView(miniSubtitle)
        miniPlayer!!.addView(miniInfo, LinearLayout.LayoutParams(0, -2, 1f))
        miniPlay = TextView(this).apply {
            text = "▶"; textSize = 18f; gravity = Gravity.CENTER; setTextColor(accent); layoutParams = LinearLayout.LayoutParams(dp(42), dp(40))
            setOnClickListener {
                val station = miniStation ?: return@setOnClickListener
                if (miniIsPlaying) { startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_PAUSE)); miniIsPlaying = false; text = "▶" }
                else { startPlayer(station); miniIsPlaying = true; text = "Ⅱ" }
            }
        }
        miniPlayer!!.addView(miniPlay)
        root.addView(miniPlayer, LinearLayout.LayoutParams(-1, dp(56)).apply { topMargin = dp(7); bottomMargin = dp(7) })

        val nav = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER; setPadding(0, dp(5), 0, dp(2)); setBackgroundDrawable(rounded(surface, 15, line)) }
        listOf("◉" to "Радио", "★" to "Избранное", "◷" to "История", "⚙" to "Настройки").forEachIndexed { index, item ->
            val cell = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(0, dp(3), 0, dp(3)) }
            cell.addView(TextView(this).apply { text = item.first; textSize = 18f; gravity = Gravity.CENTER; setTextColor(if (index == 0) accent else muted) })
            cell.addView(TextView(this).apply { text = item.second; textSize = 9f; gravity = Gravity.CENTER; setTextColor(if (index == 0) accent else muted) })
            cell.setOnClickListener { when (index) { 1 -> showFavorites(); 2 -> showHistory(); 3 -> showSettings() } }
            nav.addView(cell, LinearLayout.LayoutParams(0, -2, 1f))
        }
        root.addView(nav, LinearLayout.LayoutParams(-1, dp(48)))
        setContentView(root)
    }

    private fun rounded(fill: Int, radius: Int, stroke: Int): android.graphics.drawable.GradientDrawable =
        android.graphics.drawable.GradientDrawable().apply { setColor(fill); cornerRadius = dp(radius).toFloat(); setStroke(dp(1), stroke) }

    private fun updateGenreChips() {
        val dark = isNight()
        val accent = Color.parseColor(if (dark) "#F5A623" else "#D97706")
        val surface = Color.parseColor(if (dark) "#12161F" else "#FFFFFF")
        val line = Color.parseColor(if (dark) "#292F3A" else "#DCE2EA")
        val muted = Color.parseColor(if (dark) "#A0AAB8" else "#4B5568")
        genreButtons.forEach { (key, view) ->
            val active = key == activeGenre
            view.setTextColor(if (active) Color.parseColor("#0B0D11") else muted)
            view.setBackgroundDrawable(rounded(if (active) accent else surface, 30, if (active) accent else line))
            view.typeface = android.graphics.Typeface.create("sans-serif", if (active) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL)
        }
    }

    private fun updateSortButtons(row: LinearLayout) {
        val accent = Color.parseColor(if (isNight()) "#F5A623" else "#D97706")
        val muted = Color.parseColor(if (isNight()) "#687385" else "#7C8698")
        for (i in 0 until row.childCount) {
            val child = row.getChildAt(i) as? TextView ?: continue
            val index = child.tag as? Int ?: continue
            child.setTextColor(if (index == sortMode) accent else muted)
            child.typeface = android.graphics.Typeface.create("sans-serif", if (index == sortMode) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL)
        }
    }

    private fun renderFeatured() {
        if (!::featuredShelf.isInitialized) return
        featuredShelf.removeAllViews()
        val dark = isNight()
        val surface = Color.parseColor(if (dark) "#12161F" else "#FFFFFF")
        val line = Color.parseColor(if (dark) "#292F3A" else "#DCE2EA")
        val titleColor = Color.parseColor(if (dark) "#F3F5F8" else "#111622")
        val muted = Color.parseColor(if (dark) "#687385" else "#7C8698")
        allStations.filter { it.bitrate >= 192 }.sortedWith(compareByDescending<RadioStation> { it.bitrate }.thenByDescending { it.clickcount }).take(6).forEach { station ->
            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL; setPadding(dp(11), dp(9), dp(11), dp(8)); setBackgroundDrawable(rounded(surface, 14, line))
                setOnClickListener { openStation(station) }
            }
            val top = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
            val artwork = ImageView(this).apply { layoutParams = LinearLayout.LayoutParams(dp(36), dp(36)); scaleType = ImageView.ScaleType.CENTER_CROP }
            FaviconLoader.load(station.favicon, artwork); top.addView(artwork)
            top.addView(TextView(this).apply {
                text = "${station.bitrate}k"; textSize = 9f; setTextColor(Color.parseColor("#2EE59D")); gravity = Gravity.CENTER
                setPadding(dp(6), dp(3), dp(6), dp(3)); setBackgroundDrawable(rounded(Color.parseColor(if (dark) "#203B35" else "#E0F5EC"), 6, Color.TRANSPARENT))
                layoutParams = LinearLayout.LayoutParams(-2, -2).apply { leftMargin = dp(8) }
            })
            card.addView(top)
            card.addView(TextView(this).apply { text = station.name; textSize = 12f; setTextColor(titleColor); typeface = android.graphics.Typeface.DEFAULT_BOLD; maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END; setPadding(0, dp(6), 0, dp(2)) })
            card.addView(TextView(this).apply { text = "${station.codec} · ${station.groupTitle ?: "Hi-Fi"}"; textSize = 9f; setTextColor(muted); maxLines = 1 })
            featuredShelf.addView(card, LinearLayout.LayoutParams(dp(150), -1).apply { rightMargin = dp(8) })
        }
    }

    private fun updateMiniPlayer(station: RadioStation) {
        miniStation = station; miniTitle?.text = station.name
        miniSubtitle?.text = "${station.codec} · ${station.bitrate} kbps"
        miniPlayer?.visibility = View.VISIBLE; miniIsPlaying = true; miniPlay?.text = "Ⅱ"
    }

    private fun loadStations(force: Boolean) {
        swipe.isRefreshing = true
        status.text = getString(R.string.loading)
        viewModel.load(force)
    }


    private fun filter(query: String) {
        val q = query.trim().toLowerCase()
        val keywords = when (activeGenre) {
            "pop" -> listOf("pop", "hit", "top 40", "russian")
            "rock" -> listOf("rock", "metal", "indie", "punk", "alternative", "grunge")
            "jazz" -> listOf("jazz", "lounge", "chill", "acoustic", "relax")
            "electronic" -> listOf("electronic", "dance", "club", "house", "ambient", "deep")
            "classical" -> listOf("classical", "classic", "symphony", "piano", "opera", "instrumental")
            "retro" -> listOf("retro", "80s", "90s", "70s", "disco", "oldies")
            "news" -> listOf("news", "talk", "business", "culture")
            else -> emptyList()
        }
        val filtered = allStations.filter { station ->
            val hay = "${station.name} ${station.tags.orEmpty()} ${station.groupTitle.orEmpty()} ${station.codec}".toLowerCase()
            (q.isEmpty() || hay.contains(q)) && (keywords.isEmpty() || keywords.any { hay.contains(it) })
        }
        visibleStations = when (sortMode) {
            1 -> filtered.sortedBy { it.name.toLowerCase() }
            2 -> filtered.sortedBy { (it.groupTitle ?: it.tags ?: "").toLowerCase() }
            else -> filtered.sortedByDescending { it.clickcount }
        }
        if (::stationCount.isInitialized) stationCount.text = "СТАНЦИИ · ${visibleStations.size}"
        adapter.notifyDataSetChanged()
    }

    private fun openStation(station: RadioStation) {
        currentSpectrum?.release()
        selected = station
        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
            setPadding(dp(20), dp(18), dp(20), dp(18))
            setBackgroundColor(Color.parseColor(if (isNight()) "#0B0D11" else "#EFF2F6"))
        }
        val icon = ImageView(this).apply { layoutParams = LinearLayout.LayoutParams(dp(104), dp(104)); scaleType = ImageView.ScaleType.CENTER_CROP
            setBackgroundDrawable(rounded(Color.parseColor(if (isNight()) "#12161F" else "#FFFFFF"), 22, Color.parseColor(if (isNight()) "#292F3A" else "#DCE2EA"))) }
        FaviconLoader.load(station.favicon, icon); panel.addView(icon)
        updateMiniPlayer(station)
        panel.addView(TextView(this).apply { text = station.name; textSize = 21f; gravity = Gravity.CENTER; setPadding(0, dp(12), 0, dp(6))
            setTextColor(Color.parseColor(if (isNight()) "#F3F5F8" else "#111622"))
            typeface = android.graphics.Typeface.DEFAULT_BOLD })
        panel.addView(TextView(this).apply { text = listOfNotNull(station.tags?.takeIf { it.isNotBlank() }, station.codec, if (station.bitrate > 0) getString(R.string.station_bitrate, station.bitrate) else null).joinToString(" · "); gravity = Gravity.CENTER; textSize = 13f; setTextColor(Color.parseColor(if (isNight()) "#A0AAB8" else "#4B5568")) })
        val spectrum = SpectrumView(this).apply { layoutParams = LinearLayout.LayoutParams(-1, dp(116)); useDemo(); setStyle(prefs.getInt("visualizer_style", 0))
            setBackgroundColor(Color.parseColor(if (isNight()) "#080A0E" else "#E3E8F0")) }
        val visualizerStyle = Spinner(this)
        visualizerStyle.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, arrayOf(getString(R.string.visualizer_spectrum), getString(R.string.visualizer_wave), getString(R.string.visualizer_radial), getString(R.string.visualizer_particles)))
        visualizerStyle.setSelection(prefs.getInt("visualizer_style", 0).coerceIn(0, 3))
        visualizerStyle.onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) {}
            override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: View?, position: Int, id: Long) { spectrum.setStyle(position); prefs.edit().putInt("visualizer_style", position).apply(); scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("visualizer_style", position.toString()) } } }
        }
        panel.addView(visualizerStyle)
        currentSpectrum = spectrum
        panel.addView(spectrum)
        visualizerDemoLabel = TextView(this).apply { text = if (spectrum.isDemo()) getString(R.string.demo) + " · " + getString(R.string.demo_reason) else ""; textSize = 10f; gravity = Gravity.CENTER }; panel.addView(visualizerDemoLabel)
        if (Build.VERSION.SDK_INT >= 23 && ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED && lastAudioSessionId != 0) spectrum.attach(lastAudioSessionId)
        if (Build.VERSION.SDK_INT >= 23 && ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            androidx.appcompat.app.AlertDialog.Builder(this)
                .setTitle(R.string.visualizer_permission_title)
                .setMessage(R.string.visualizer_permission)
                .setPositiveButton(R.string.allow) { _, _ -> ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.RECORD_AUDIO), 77) }
                .setNegativeButton(R.string.not_now, null).show()
        }
        if (station.streamUrl.startsWith("http://", true)) panel.addView(TextView(this).apply { text = getString(R.string.http_warning); setTextColor(0xFFFF9800.toInt()); gravity = Gravity.CENTER; setPadding(0, dp(8), 0, dp(8)) })
        lateinit var dialog: androidx.appcompat.app.AlertDialog
        val play = Button(this).apply { text = getString(R.string.play); stylePlayerButton(this, true); setOnClickListener { startPlayer(station) } }
        panel.addView(play)
        val navigation = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER }
        navigation.addView(Button(this@MainActivity).apply { text = "|◀"; stylePlayerButton(this); setOnClickListener { sendPlayerAction(RadioPlayerService.ACTION_PREVIOUS) } })
        navigation.addView(Button(this@MainActivity).apply { text = "▶|"; stylePlayerButton(this); setOnClickListener { sendPlayerAction(RadioPlayerService.ACTION_NEXT) } })
        panel.addView(navigation)
        val pause = Button(this).apply { text = getString(R.string.pause); stylePlayerButton(this); setOnClickListener { startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_PAUSE)) } }
        panel.addView(pause)
        val stop = Button(this).apply { text = getString(R.string.stop); stylePlayerButton(this); setOnClickListener { startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_STOP)); dialog.dismiss() } }
        panel.addView(stop)
        val favorite = Button(this).apply { text = if (favorites.contains(station.stationuuid)) getString(R.string.remove_favorite) else getString(R.string.favorite); stylePlayerButton(this); setOnClickListener { chooseFavoriteGroup(station, this) } }
        panel.addView(favorite)
        val recordControl = Button(this).apply {
            text = getString(if (recordingActive) R.string.record_stop else R.string.record_start)
            stylePlayerButton(this)
            setOnClickListener {
                if (recordingActive) startService(Intent(this@MainActivity, RadioRecordingService::class.java).setAction(RadioRecordingService.ACTION_STOP))
                else if (Build.VERSION.SDK_INT in 23..28 && ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    pendingRecordStation = station
                    ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), 79)
                } else startRecording(station)
            }
        }
        recordButton = recordControl
        panel.addView(recordControl)
        val sleep = Button(this).apply {
            text = getString(R.string.sleep_timer)
            stylePlayerButton(this)
            setOnClickListener {
                val labels = resources.getStringArray(R.array.sleep_timer_options)
                val minutes = intArrayOf(0, 15, 30, 45, 60, 90)
                androidx.appcompat.app.AlertDialog.Builder(this@MainActivity).setTitle(R.string.sleep_timer)
                    .setItems(labels) { _, which -> if (RadioPlayerService.isRunning) { startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_SLEEP_TIMER).putExtra(RadioPlayerService.EXTRA_SLEEP_MINUTES, minutes[which])); Toast.makeText(this@MainActivity, if (which == 0) getString(R.string.timer_cancelled) else getString(R.string.timer_set, minutes[which]), Toast.LENGTH_SHORT).show() } else Toast.makeText(this@MainActivity, R.string.play_first, Toast.LENGTH_SHORT).show() }.show()
            }
        }
        panel.addView(sleep)
        val eq = Spinner(this)
        eq.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, arrayOf(getString(R.string.eq_normal), getString(R.string.eq_classical), getString(R.string.eq_dance), getString(R.string.eq_hiphop), getString(R.string.eq_jazz), getString(R.string.eq_pop), getString(R.string.eq_rock)))
        eq.setSelection(prefs.getInt("eq_preset", 0).coerceIn(0, 6))
        eq.onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) {}
            override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: View?, position: Int, id: Long) {
                prefs.edit().putInt("eq_preset", position).apply()
                scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("eq_preset", position.toString()) } }
                if (RadioPlayerService.isRunning) startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_EQUALIZER).putExtra(RadioPlayerService.EXTRA_EQ_PRESET, position))
            }
        }
        panel.addView(eq)
        if (Build.VERSION.SDK_INT >= 19) {
            val boost = CheckBox(this).apply {
                text = getString(R.string.volume_boost)
                isChecked = prefs.getBoolean("boost", false)
                setOnCheckedChangeListener { _, checked -> prefs.edit().putBoolean("boost", checked).apply(); scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("boost", checked.toString()) } }; if (RadioPlayerService.isRunning) startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_BOOST).putExtra(RadioPlayerService.EXTRA_BOOST, checked)) }
            }
            panel.addView(boost)
        }
        val playerScroll = ScrollView(this).apply { isFillViewport = true; addView(panel) }
        dialog = androidx.appcompat.app.AlertDialog.Builder(this).setTitle(station.name).setView(playerScroll).setNegativeButton(R.string.cancel, null).create()
        dialog.show()
        dialog.window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    }

    private fun stylePlayerButton(button: Button, primary: Boolean = false) {
        val dark = isNight()
        val accent = Color.parseColor(if (dark) "#F5A623" else "#D97706")
        val surface = Color.parseColor(if (dark) "#1A202D" else "#FFFFFF")
        val line = Color.parseColor(if (dark) "#292F3A" else "#DCE2EA")
        button.isAllCaps = false
        button.textSize = 13f
        button.setTextColor(if (primary) Color.parseColor("#0B0D11") else Color.parseColor(if (dark) "#F3F5F8" else "#111622"))
        button.setPadding(dp(14), dp(10), dp(14), dp(10))
        button.setBackgroundDrawable(rounded(if (primary) accent else surface, 13, if (primary) accent else line))
    }

    private fun sendPlayerAction(action: String) {
        val intent = Intent(this, RadioPlayerService::class.java).setAction(action)
        if (Build.VERSION.SDK_INT >= 26 && action != RadioPlayerService.ACTION_PAUSE && action != RadioPlayerService.ACTION_STOP) ContextCompat.startForegroundService(this, intent)
        else startService(intent)
    }
    private fun startRecording(station: RadioStation) {
        val intent = Intent(this, RadioRecordingService::class.java).setAction(RadioRecordingService.ACTION_START)
            .putExtra(RadioRecordingService.EXTRA_URL, station.streamUrl)
            .putExtra(RadioRecordingService.EXTRA_NAME, station.name)
            .putExtra(RadioRecordingService.EXTRA_CODEC, station.codec.orEmpty())
        if (Build.VERSION.SDK_INT >= 26) ContextCompat.startForegroundService(this, intent) else startService(intent)
    }
    private fun startPlayer(station: RadioStation) {
        updateMiniPlayer(station)
        RadioQueue.setCurrent(this, station)
        rememberRecent(station)
        scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).addHistory(station) } }
        val intent = Intent(this, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_PLAY)
            .putExtra(RadioPlayerService.EXTRA_URL, station.streamUrl).putExtra(RadioPlayerService.EXTRA_NAME, station.name)
        if (Build.VERSION.SDK_INT >= 26) ContextCompat.startForegroundService(this, intent) else startService(intent)
        Toast.makeText(this, getString(R.string.connecting_station, station.name), Toast.LENGTH_SHORT).show()
    }
    private fun rememberRecent(station: RadioStation) {
        val recent = JSONArray(prefs.getString("recent", "[]"))
        val values = (0 until recent.length()).map { recent.optString(it) }.filter { it != station.stationuuid }.toMutableList()
        values.add(0, station.stationuuid)
        prefs.edit().putString("recent", JSONArray(values.take(50)).toString()).apply()
    }
    private fun chooseFavoriteGroup(station: RadioStation, button: Button) {
        if (favorites.contains(station.stationuuid)) {
            toggleFavorite(station, null)
            button.text = getString(R.string.favorite)
            return
        }
        scope.launch {
            val groups = withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).favoriteGroups() }.ifEmpty { listOf(getString(R.string.favorites)) }
            val labels = groups + getString(R.string.create_group)
            androidx.appcompat.app.AlertDialog.Builder(this@MainActivity).setTitle(R.string.favorite_group)
                .setItems(labels.toTypedArray()) { _, which ->
                    if (which < groups.size) { toggleFavorite(station, groups[which]); button.text = getString(R.string.remove_favorite) }
                    else {
                        val field = EditText(this@MainActivity).apply { hint = getString(R.string.group_name) }
                        androidx.appcompat.app.AlertDialog.Builder(this@MainActivity).setTitle(R.string.create_group).setView(field)
                            .setPositiveButton(R.string.save) { _, _ -> val group = field.text.toString().trim().ifBlank { getString(R.string.favorites) }; toggleFavorite(station, group); button.text = getString(R.string.remove_favorite) }
                            .setNegativeButton(R.string.cancel, null).show()
                    }
                }.setNegativeButton(R.string.cancel, null).show()
        }
    }
    private fun toggleFavorite(station: RadioStation, group: String?) {
        val added = favorites.add(station.stationuuid)
        if (!added) favorites.remove(station.stationuuid)
        prefs.edit().putString("favorites", JSONArray(favorites).toString()).apply()
        scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).setFavorite(station, added, group ?: getString(R.string.favorites)) } }
    }
    private fun showStationCollection(title: String, stations: List<RadioStation>, subtitles: Map<String, String> = emptyMap()) {
        val dark = isNight()
        val bg = Color.parseColor(if (dark) "#0B0D11" else "#EFF2F6")
        val surface = Color.parseColor(if (dark) "#12161F" else "#FFFFFF")
        val primary = Color.parseColor(if (dark) "#F3F5F8" else "#111622")
        val secondary = Color.parseColor(if (dark) "#A0AAB8" else "#4B5568")
        val muted = Color.parseColor(if (dark) "#687385" else "#7C8698")
        val line = Color.parseColor(if (dark) "#292F3A" else "#DCE2EA")
        val accent = Color.parseColor(if (dark) "#F5A623" else "#D97706")
        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(16), dp(14), dp(16), dp(12)); setBackgroundColor(bg) }
        val header = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        header.addView(TextView(this).apply { text = title; textSize = 21f; setTextColor(primary); typeface = android.graphics.Typeface.DEFAULT_BOLD }, LinearLayout.LayoutParams(0, -2, 1f))
        content.addView(header)
        content.addView(TextView(this).apply { text = "${stations.size} станций"; textSize = 11f; setTextColor(muted); setPadding(0, dp(5), 0, dp(12)) })
        val listContent = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        if (stations.isEmpty()) {
            listContent.addView(TextView(this).apply { text = getString(R.string.favorites_empty); textSize = 14f; setTextColor(secondary); gravity = Gravity.CENTER; setPadding(dp(12), dp(30), dp(12), dp(30)) })
        }
        stations.forEach { station ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(11), dp(10), dp(11), dp(10)); setBackgroundDrawable(rounded(surface, 15, line))
                setOnClickListener { startPlayer(station); collectionDialog?.dismiss() }
            }
            val art = ImageView(this).apply { layoutParams = LinearLayout.LayoutParams(dp(46), dp(46)); scaleType = ImageView.ScaleType.CENTER_CROP }
            FaviconLoader.load(station.favicon, art); row.addView(art)
            val info = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(11), 0, dp(5), 0) }
            info.addView(TextView(this).apply { text = station.name; textSize = 14f; setTextColor(primary); typeface = android.graphics.Typeface.DEFAULT_BOLD; maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END })
            info.addView(TextView(this).apply { text = subtitles[station.stationuuid] ?: station.tags.orEmpty(); textSize = 10.5f; setTextColor(secondary); maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END })
            info.addView(TextView(this).apply { text = "${station.codec} · ${station.bitrate} kbps"; textSize = 9.5f; setTextColor(muted) })
            row.addView(info, LinearLayout.LayoutParams(0, -2, 1f))
            row.addView(TextView(this).apply { text = "▶"; textSize = 16f; setTextColor(accent); gravity = Gravity.CENTER; layoutParams = LinearLayout.LayoutParams(dp(30), dp(40)) })
            listContent.addView(row, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(8) })
        }
        val scroll = ScrollView(this).apply { isFillViewport = true; addView(listContent) }
        content.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        val dialog = androidx.appcompat.app.AlertDialog.Builder(this).setView(content).setNegativeButton(R.string.cancel, null).create()
        collectionDialog = dialog
        dialog.show()
        dialog.window?.setBackgroundDrawableResource(android.R.color.transparent)
        dialog.window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    }

    private var collectionDialog: androidx.appcompat.app.AlertDialog? = null

    private fun showFavorites() {
        scope.launch {
            val saved = withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).favoriteStations() }
            if (saved.isEmpty()) {
                showStationCollection(getString(R.string.favorites), emptyList())
                return@launch
            }
            showStationCollection(getString(R.string.favorites), saved.map { it.first }, saved.associate { it.first.stationuuid to it.second })
        }
    }

    private fun showHistory() {
        scope.launch {
            val recent = withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).recentStations() }
            showStationCollection(getString(R.string.history), recent)
        }
    }

    private fun readStringSet(key: String): Set<String> = runCatching { val a = JSONArray(prefs.getString(key, "[]")); (0 until a.length()).map { a.getString(it) }.toSet() }.getOrDefault(emptySet())


    private fun showSettings() {
        val dark = isNight()
        val bg = Color.parseColor(if (dark) "#0B0D11" else "#EFF2F6")
        val surface = Color.parseColor(if (dark) "#12161F" else "#FFFFFF")
        val primary = Color.parseColor(if (dark) "#F3F5F8" else "#111622")
        val secondary = Color.parseColor(if (dark) "#A0AAB8" else "#4B5568")
        val muted = Color.parseColor(if (dark) "#687385" else "#7C8698")
        val line = Color.parseColor(if (dark) "#292F3A" else "#DCE2EA")
        val accent = Color.parseColor(if (dark) "#F5A623" else "#D97706")
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(16), dp(14), dp(16), dp(12)); setBackgroundColor(bg) }
        val header = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val heading = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        heading.addView(TextView(this).apply { text = "Настройки"; textSize = 22f; setTextColor(primary); typeface = android.graphics.Typeface.DEFAULT_BOLD })
        heading.addView(TextView(this).apply { text = "Настройте звучание и внешний вид"; textSize = 11f; setTextColor(muted) })
        header.addView(heading, LinearLayout.LayoutParams(0, -2, 1f))
        val close = TextView(this).apply { text = "✕"; textSize = 18f; gravity = Gravity.CENTER; setTextColor(secondary); setPadding(dp(12), dp(8), dp(12), dp(8)) }
        header.addView(close); root.addView(header)
        val body = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        fun section(title: String, subtitle: String, content: View) {
            val card = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(14), dp(12), dp(14), dp(12)); setBackgroundDrawable(rounded(surface, 15, line)) }
            card.addView(TextView(this).apply { text = title; textSize = 14f; setTextColor(primary); typeface = android.graphics.Typeface.DEFAULT_BOLD })
            card.addView(TextView(this).apply { text = subtitle; textSize = 10.5f; setTextColor(muted); setPadding(0, dp(3), 0, dp(9)) })
            card.addView(content)
            body.addView(card, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(9) })
        }
        val themeRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf("Системная", "Светлая", "Тёмная").forEachIndexed { index, label ->
            val selectedTheme = prefs.getInt("theme", 0) == index
            themeRow.addView(TextView(this).apply {
                text = label; textSize = 11f; gravity = Gravity.CENTER; setPadding(dp(7), dp(9), dp(7), dp(9))
                setTextColor(if (selectedTheme) Color.parseColor("#0B0D11") else secondary)
                setBackgroundDrawable(rounded(if (selectedTheme) accent else bg, 10, if (selectedTheme) accent else line))
                setOnClickListener {
                    prefs.edit().putInt("theme", index).apply()
                    scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("theme", index.toString()) } }
                    applyTheme(); recreate()
                }
            }, LinearLayout.LayoutParams(0, -2, 1f).apply { rightMargin = dp(5) })
        }
        section("Внешний вид", "Светлая, тёмная или системная цветовая схема", themeRow)

        val playback = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        playback.addView(Switch(this).apply {
            text = "Автоподключение"; textSize = 13f; setTextColor(primary); isChecked = prefs.getBoolean("autoconnect", false)
            setOnCheckedChangeListener { _, enabled ->
                prefs.edit().putBoolean("autoconnect", enabled).apply()
                scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("autoconnect", enabled.toString()) } }
            }
        })
        if (Build.VERSION.SDK_INT >= 19) playback.addView(Switch(this).apply {
            text = "Усиление громкости"; textSize = 13f; setTextColor(primary); isChecked = prefs.getBoolean("boost", false)
            setOnCheckedChangeListener { _, enabled ->
                prefs.edit().putBoolean("boost", enabled).apply()
                scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("boost", enabled.toString()) } }
                if (RadioPlayerService.isRunning) startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_BOOST).putExtra(RadioPlayerService.EXTRA_BOOST, enabled))
            }
        })
        section("Воспроизведение", "Поведение плеера и уровень сигнала", playback)

        val audioTools = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        audioTools.addView(TextView(this).apply {
            text = "Визуализатор  ·  ${arrayOf("Спектр", "Осциллограф", "Круговой", "Частицы")[prefs.getInt("visualizer_style", 0).coerceIn(0, 3)]}"
            textSize = 12f; setTextColor(primary); setPadding(0, dp(5), 0, dp(10))
            setOnClickListener { showVisualizerSettings() }
        })
        audioTools.addView(TextView(this).apply {
            text = "Эквалайзер  ·  ${arrayOf("Обычный", "Классика", "Танцевальный", "Хип-хоп", "Джаз", "Поп", "Рок")[prefs.getInt("eq_preset", 0).coerceIn(0, 6)]}"
            textSize = 12f; setTextColor(primary); setPadding(0, dp(5), 0, dp(8))
            setOnClickListener {
                val options = arrayOf(getString(R.string.eq_normal), getString(R.string.eq_classical), getString(R.string.eq_dance), getString(R.string.eq_hiphop), getString(R.string.eq_jazz), getString(R.string.eq_pop), getString(R.string.eq_rock))
                androidx.appcompat.app.AlertDialog.Builder(this@MainActivity).setTitle(R.string.eq_normal)
                    .setSingleChoiceItems(options, prefs.getInt("eq_preset", 0)) { dialog, which ->
                        prefs.edit().putInt("eq_preset", which).apply()
                        scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("eq_preset", which.toString()) } }
                        if (RadioPlayerService.isRunning) startService(Intent(this@MainActivity, RadioPlayerService::class.java).setAction(RadioPlayerService.ACTION_EQUALIZER).putExtra(RadioPlayerService.EXTRA_EQ_PRESET, which))
                        dialog.dismiss()
                    }.setNegativeButton(R.string.cancel, null).show()
            }
        })
        section("Звук", "Эффекты и визуальное сопровождение", audioTools)

        val catalogTools = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        listOf("Обновить каталог" to { loadStations(true) }, "Импортировать плейлист M3U" to { launchM3uImport() }).forEach { item ->
            catalogTools.addView(TextView(this).apply {
                text = "›  ${item.first}"; textSize = 13f; setTextColor(accent); setPadding(0, dp(8), 0, dp(8))
                setOnClickListener { item.second() }
            })
        }
        section("Каталог", "Радиостанции и пользовательские плейлисты", catalogTools)
        val scroll = ScrollView(this).apply { isFillViewport = true; addView(body) }
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        val dialog = androidx.appcompat.app.AlertDialog.Builder(this).setView(root).create()
        close.setOnClickListener { dialog.dismiss() }
        dialog.show()
        dialog.window?.setBackgroundDrawableResource(android.R.color.transparent)
        dialog.window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    }

    private fun showVisualizerSettings() {
        val options = arrayOf(getString(R.string.visualizer_spectrum), getString(R.string.visualizer_wave), getString(R.string.visualizer_radial), getString(R.string.visualizer_particles))
        androidx.appcompat.app.AlertDialog.Builder(this).setTitle(R.string.visualizer_settings)
            .setSingleChoiceItems(options, prefs.getInt("visualizer_style", 0)) { dialog, which -> prefs.edit().putInt("visualizer_style", which).apply(); scope.launch { withContext(Dispatchers.IO) { ServiceLocator.repository(this@MainActivity).saveSetting("visualizer_style", which.toString()) } }; dialog.dismiss() }
            .setNegativeButton(R.string.cancel, null).show()
    }
    private fun applyTheme() { AppCompatDelegate.setDefaultNightMode(when (prefs.getInt("theme", 0)) { 1 -> AppCompatDelegate.MODE_NIGHT_NO; 2 -> AppCompatDelegate.MODE_NIGHT_YES; else -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM }) }
    private fun isNight() = (resources.configuration.uiMode and 0x30) == 0x20
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 77 && grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED && lastAudioSessionId != 0) {
            currentSpectrum?.attach(lastAudioSessionId)
            visualizerDemoLabel?.text = if (currentSpectrum?.isDemo() == true) getString(R.string.demo) + " · " + getString(R.string.demo_reason) else ""
        }
        if (requestCode == 79 && grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) pendingRecordStation?.let { startRecording(it); pendingRecordStation = null }
    }
    override fun onDestroy() { runCatching { unregisterReceiver(sessionReceiver) }; currentSpectrum?.release(); scope.cancel(); super.onDestroy() }

    private inner class StationAdapter : BaseAdapter() {
        override fun getCount() = visibleStations.size
        override fun getItem(position: Int) = visibleStations[position]
        override fun getItemId(position: Int) = position.toLong()
        override fun getView(position: Int, convertView: View?, parent: ViewGroup): View {
            val dark = isNight()
            val primary = Color.parseColor(if (dark) "#F3F5F8" else "#111622")
            val secondary = Color.parseColor(if (dark) "#A0AAB8" else "#4B5568")
            val muted = Color.parseColor(if (dark) "#687385" else "#7C8698")
            val line = Color.parseColor(if (dark) "#292F3A" else "#DCE2EA")
            val accent = Color.parseColor(if (dark) "#F5A623" else "#D97706")
            val row = convertView as? LinearLayout ?: LinearLayout(this@MainActivity).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(11), dp(10), dp(10), dp(10))
                addView(ImageView(this@MainActivity).apply {
                    id = 101; layoutParams = LinearLayout.LayoutParams(dp(48), dp(48))
                    scaleType = ImageView.ScaleType.CENTER_CROP
                })
                addView(LinearLayout(this@MainActivity).apply {
                    orientation = LinearLayout.VERTICAL; setPadding(dp(12), 0, dp(4), 0)
                    layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
                    addView(TextView(this@MainActivity).apply { id = 102; textSize = 14f; maxLines = 1; typeface = android.graphics.Typeface.DEFAULT_BOLD })
                    addView(TextView(this@MainActivity).apply { id = 103; textSize = 11f; maxLines = 1 })
                    addView(TextView(this@MainActivity).apply { id = 105; textSize = 9.5f; maxLines = 1 })
                })
                addView(TextView(this@MainActivity).apply { id = 104; text = "☆"; textSize = 21f; gravity = Gravity.CENTER; layoutParams = LinearLayout.LayoutParams(dp(28), dp(42)) })
            }
            val station = getItem(position)
            val isCurrent = miniStation?.stationuuid == station.stationuuid
            row.setBackgroundDrawable(rounded(if (isCurrent) Color.parseColor(if (dark) "#1A202D" else "#FFF8ED") else Color.parseColor(if (dark) "#12161F" else "#FFFFFF"), 15, if (isCurrent) accent else line))
            FaviconLoader.load(station.favicon, row.findViewById(101))
            row.findViewById<TextView>(102).apply { text = station.name; setTextColor(if (isCurrent) accent else primary) }
            row.findViewById<TextView>(103).apply { text = station.tags?.take(54).orEmpty().ifBlank { station.country.orEmpty() }; setTextColor(secondary) }
            row.findViewById<TextView>(105).apply { text = "${station.codec} · ${station.bitrate} kbps"; setTextColor(muted) }
            row.findViewById<TextView>(104).apply {
                text = if (favorites.contains(station.stationuuid)) "★" else "☆"
                setTextColor(if (favorites.contains(station.stationuuid)) accent else muted)
            }
            return row
        }
    }
}

private class SimpleTextWatcher(private val changed: (String) -> Unit) : android.text.TextWatcher {
    override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
    override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) { changed(s?.toString().orEmpty()) }
    override fun afterTextChanged(s: android.text.Editable?) {}
}
