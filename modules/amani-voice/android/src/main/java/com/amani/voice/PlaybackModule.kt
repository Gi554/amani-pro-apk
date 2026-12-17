package com.amani.voice

import android.media.MediaDataSource
import android.media.MediaPlayer
import android.view.WindowManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private class Clip(private val bytes: ByteArray) : MediaDataSource() {
  override fun getSize() = bytes.size.toLong()
  override fun readAt(position: Long, buffer: ByteArray, offset: Int, size: Int): Int {
    if (size == 0) return 0
    if (position < 0 || position >= bytes.size) return -1
    val count = minOf(size, bytes.size - position.toInt())
    bytes.copyInto(buffer, offset, position.toInt(), position.toInt() + count)
    return count
  }
  override fun close() { bytes.fill(0) }
}

class PlaybackModule : Module() {
  private var foreground = true
  private var owner: String? = null
  private var player: MediaPlayer? = null
  private var source: Clip? = null

  // Only while sound is playing: a long track must not stop because the screen went off.
  private fun keepScreenOn(on: Boolean) {
    val activity = appContext.currentActivity ?: return
    activity.runOnUiThread {
      if (on) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
  }

  @Synchronized private fun pause() {
    runCatching { if (player?.isPlaying == true) player?.pause() }
    keepScreenOn(false)
  }

  @Synchronized private fun clear() {
    keepScreenOn(false)
    owner = null
    runCatching { player?.release() }
    player = null
    source?.close()
    source = null
  }

  @Synchronized private fun prepare(id: String, bytes: ByteArray) {
    check(bytes.size in 1..33554432)
    clear()
    try {
      val clip = Clip(bytes)
      source = clip
      val audio = MediaPlayer()
      player = audio
      audio.setOnCompletionListener { keepScreenOn(false) }
      audio.setDataSource(clip)
      audio.prepare()
      check(audio.duration > 0)
      owner = id
    } catch (e: Exception) {
      clear()
      throw e
    }
  }

  @Synchronized private fun control(id: String, action: String, ms: Int): Map<String,Any> {
    val audio = requireNotNull(player)
    check(id == owner && (foreground || action != "play"))
    when (action) {
      "play" -> {
        audio.start()
        keepScreenOn(true)
      }
      "pause" -> pause()
      "seek" -> audio.seekTo(ms.coerceIn(0,audio.duration))
    }
    return mapOf("playing" to audio.isPlaying, "position" to audio.currentPosition, "duration" to audio.duration)
  }

  override fun definition() = ModuleDefinition {
    Name("AmaniPlayback")
    AsyncFunction("prepare") { id: String, bytes: ByteArray -> prepare(id,bytes) }
    AsyncFunction("control") { id: String, action: String, ms: Int -> control(id,action,ms) }
    AsyncFunction("stop") { id: String ->
      synchronized(this@PlaybackModule) { if (owner == id) clear() }
    }
    OnActivityEntersBackground { synchronized(this@PlaybackModule) { foreground = false; pause() } }
    OnActivityEntersForeground { synchronized(this@PlaybackModule) { foreground = true } }
    OnDestroy { clear() }
  }
}
