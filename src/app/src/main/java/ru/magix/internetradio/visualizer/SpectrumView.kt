package ru.magix.internetradio.visualizer

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.media.audiofx.Visualizer
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.Choreographer
import android.view.View
import kotlin.math.*
import java.util.Random

/** Four Canvas visualizers fed by android.media.audiofx.Visualizer. Demo mode is explicit. */
class SpectrumView(context: Context) : View(context) {
    companion object { const val SPECTRUM = 0; const val WAVE = 1; const val RADIAL = 2; const val PARTICLES = 3 }
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val bars = FloatArray(48)
    private val wave = FloatArray(96)
    private val random = Random(23L)
    private val handler = Handler(Looper.getMainLooper())
    private var visualizer: Visualizer? = null
    private var demo = true
    private var running = false
    private var phase = 0f
    private var style = SPECTRUM
    private var choreographerCallback: Any? = null
    private val particles = ArrayList<Particle>()
    private data class Particle(var x: Float, var y: Float, var vx: Float, var vy: Float, var life: Float, val band: Int)

    fun setStyle(value: Int) { style = value.coerceIn(0, 3); invalidate() }
    fun getStyle(): Int = style

    fun attach(audioSessionId: Int) {
        releaseEffect()
        try {
            val effect = Visualizer(audioSessionId)
            effect.captureSize = Visualizer.getCaptureSizeRange()[1]
            effect.setDataCaptureListener(object : Visualizer.OnDataCaptureListener {
                override fun onWaveFormDataCapture(v: Visualizer?, data: ByteArray?, samplingRate: Int) {
                    if (data != null && data.isNotEmpty()) for (i in wave.indices) {
                        val ix = i * data.size / wave.size
                        wave[i] = ((data[ix].toInt() and 0xff) - 128) / 128f
                    }
                }
                override fun onFftDataCapture(v: Visualizer?, fft: ByteArray?, samplingRate: Int) {
                    if (fft == null || fft.size < 4) return
                    for (i in bars.indices) {
                        val bin = (2 + i * ((fft.size / 2 - 2).coerceAtLeast(1)) / bars.size).coerceIn(2, fft.size - 2)
                        val re = fft[bin].toInt(); val im = fft[bin + 1].toInt()
                        val magnitude = sqrt((re * re + im * im).toFloat()) / 180f
                        bars[i] = max(bars[i] * 0.82f, magnitude.coerceIn(0.025f, 1f))
                    }
                }
            }, Visualizer.getMaxCaptureRate() / 2, true, true)
            effect.enabled = true
            visualizer = effect
            demo = false
        } catch (_: Throwable) { demo = true }
        startFrames()
    }

    fun useDemo() { releaseEffect(); demo = true; startFrames() }
    fun isDemo() = demo

    private fun startFrames() {
        if (running) return
        running = true
        if (Build.VERSION.SDK_INT >= 16) {
            val callback = object : Choreographer.FrameCallback {
                override fun doFrame(frameTimeNanos: Long) {
                    if (!running) return
                    updateDemo(); invalidate()
                    Choreographer.getInstance().postFrameCallback(this)
                }
            }
            choreographerCallback = callback
            Choreographer.getInstance().postFrameCallback(callback)
        } else handler.postDelayed(legacyFrame, 33L)
    }
    private val legacyFrame = object : Runnable {
        override fun run() { if (!running) return; updateDemo(); invalidate(); handler.postDelayed(this, 33L) }
    }
    private fun updateDemo() {
        phase += 0.025f
        if (!demo) { for (i in bars.indices) bars[i] *= 0.985f; return }
        phase += 0.095f
        for (i in bars.indices) bars[i] = (0.08f + abs(sin(phase + i * 0.31f)) * 0.45f + random.nextFloat() * 0.18f).coerceIn(0.04f, 0.9f)
        for (i in wave.indices) wave[i] = sin(phase * 2 + i * 0.16f) * 0.55f
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        if (width <= 0 || height <= 0) return
        when (style) {
            WAVE -> drawWave(canvas)
            RADIAL -> drawRadial(canvas)
            PARTICLES -> drawParticles(canvas)
            else -> drawSpectrum(canvas)
        }
    }
    private fun drawSpectrum(c: Canvas) {
        val gap = width * 0.006f; val bw = (width - gap * (bars.size - 1)) / bars.size
        for (i in bars.indices) {
            val h = bars[i] * height * 0.92f; val left = i * (bw + gap)
            paint.shader = android.graphics.LinearGradient(0f, height - h, 0f, height.toFloat(), Color.rgb(64, 220, 190), Color.rgb(110, 95, 245), android.graphics.Shader.TileMode.CLAMP)
            c.drawRoundRect(left, height - h, left + bw, height.toFloat(), bw * .35f, bw * .35f, paint)
        }
        paint.shader = null
    }
    private fun drawWave(c: Canvas) {
        val path = Path(); val mid = height / 2f
        for (i in wave.indices) {
            val x = i * width.toFloat() / (wave.size - 1)
            val y = mid - wave[i] * height * .42f
            if (i == 0) path.moveTo(x, y) else { val px = (i - 1) * width.toFloat() / (wave.size - 1); path.quadTo((px + x) / 2f, mid - wave[i - 1] * height * .42f, x, y) }
        }
        paint.color = Color.rgb(70, 205, 190); paint.style = Paint.Style.STROKE; paint.strokeWidth = 3f; c.drawPath(path, paint); paint.style = Paint.Style.FILL
        val mirror = Path(); for (i in wave.indices) { val x = i * width.toFloat() / (wave.size - 1); val y = mid + wave[i] * height * .42f; if (i == 0) mirror.moveTo(x, y) else mirror.lineTo(x, y) }
        paint.color = Color.argb(130, 110, 95, 245); paint.strokeWidth = 2f; paint.style = Paint.Style.STROKE; c.drawPath(mirror, paint); paint.style = Paint.Style.FILL
    }
    private fun drawRadial(c: Canvas) {
        val cx = width / 2f; val cy = height / 2f; val radius = min(width, height) * .22f
        paint.color = Color.rgb(90, 105, 245); paint.style = Paint.Style.STROKE; paint.strokeWidth = 2f
        c.drawCircle(cx, cy, radius, paint); c.drawCircle(cx, cy, radius * 1.18f, paint)
        for (i in bars.indices) {
            val a = (i.toFloat() / bars.size * Math.PI * 2 + phase * .2).toFloat()
            val r1 = radius * 1.25f; val r2 = r1 + bars[i] * min(width, height) * .23f
            paint.color = Color.rgb(65 + (i * 2 % 100), 180, 220)
            paint.strokeWidth = 2.5f; c.drawLine(cx + cos(a) * r1, cy + sin(a) * r1, cx + cos(a) * r2, cy + sin(a) * r2, paint)
        }
        paint.style = Paint.Style.FILL
    }
    private fun drawParticles(c: Canvas) {
        fun energy(from: Int, until: Int): Float = bars.slice(from until until).average().toFloat().coerceIn(.02f, 1f)
        val bands = floatArrayOf(energy(0, 8), energy(8, 28), energy(28, bars.size))
        val totalEnergy = bands.average().toFloat().coerceIn(.05f, 1f)
        for (band in bands.indices) {
            if (particles.size < 110 && random.nextFloat() < bands[band] * .45f) {
                particles.add(Particle(width * random.nextFloat(), height * random.nextFloat(),
                    (random.nextFloat() - .5f) * (1.2f + bands[band] * 2f),
                    (random.nextFloat() - .5f) * (1.2f + bands[band] * 2f), 1f, band))
            }
        }
        val iterator = particles.iterator()
        while (iterator.hasNext()) {
            val p = iterator.next(); val level = bands[p.band]
            p.x += p.vx * (1f + level * 3f); p.y += p.vy * (1f + level * 3f); p.life -= .012f
            paint.color = when (p.band) {
                0 -> Color.argb((p.life.coerceIn(0f, 1f) * 220).toInt(), 255, 145, 80)
                1 -> Color.argb((p.life.coerceIn(0f, 1f) * 220).toInt(), 65, 210, 185)
                else -> Color.argb((p.life.coerceIn(0f, 1f) * 220).toInt(), 125, 115, 255)
            }
            c.drawCircle(p.x, p.y, 1.5f + level * 3.5f, paint)
            if (p.life <= 0f || p.x < 0 || p.x > width || p.y < 0 || p.y > height) iterator.remove()
        }
        paint.color = Color.argb(25, 80, 140, 255)
        c.drawCircle(width / 2f, height / 2f, min(width, height) * (.12f + totalEnergy * .12f), paint)
    }

    private fun releaseEffect() { runCatching { visualizer?.enabled = false; visualizer?.release() }; visualizer = null }
    fun release() {
        running = false
        if (Build.VERSION.SDK_INT >= 16) {
            val callback = choreographerCallback as? Choreographer.FrameCallback
            if (callback != null) Choreographer.getInstance().removeFrameCallback(callback)
            choreographerCallback = null
        } else handler.removeCallbacks(legacyFrame)
        releaseEffect()
    }
    override fun onDetachedFromWindow() { release(); super.onDetachedFromWindow() }
}
