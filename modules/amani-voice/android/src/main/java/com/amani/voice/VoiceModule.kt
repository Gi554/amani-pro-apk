package com.amani.voice

import android.Manifest
import android.content.pm.PackageManager
import android.media.MediaRecorder
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class VoiceModule : Module() {
  private var owner: String? = null
  private var recorder: MediaRecorder? = null
  private var clip: File? = null
  private var started = 0L
  private var duration = 0L
  private var background = false

  @Synchronized private fun clear() {
    stopPreview()
    val device = recorder
    recorder = null
    owner = null
    runCatching { device?.release() }
    clip?.delete()
    clip = null
  }

  // Frees the microphone but keeps the clip. A recording that cannot be closed is deleted.
  @Synchronized private fun stopCapture() {
    val device = recorder ?: return
    duration = SystemClock.elapsedRealtime() - started
    try {
      device.stop()
      device.release()
      recorder = null
    } catch (error: Exception) {
      clear()
    }
  }

  private fun deleteClips(folder: File) {
    folder.listFiles()?.filter { it.name.startsWith("clip-") && it.extension == "m4a" }?.forEach { it.delete() }
  }

  @Synchronized private fun discard(id: String) {
    if (owner == id) clear()
  }

  @Synchronized private fun suspendCapture() {
    background = true
    stopCapture()
    stopPreview()
  }

  @Suppress("DEPRECATION")
  @Synchronized private fun begin(id: String) {
    val context = requireNotNull(appContext.reactContext)
    check(!background && owner == null && appContext.currentActivity?.isFinishing == false)
    check(context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
    val folder = File(context.cacheDir, "amani-voice")
    check(folder.isDirectory || folder.mkdir())
    deleteClips(folder)
    owner = id
    try {
      val output = File.createTempFile("clip-", ".m4a", folder)
      clip = output
      val device = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(context) else MediaRecorder()
      recorder = device
      device.setAudioSource(MediaRecorder.AudioSource.MIC)
      device.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
      device.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
      device.setAudioChannels(1)
      device.setAudioSamplingRate(44100)
      device.setAudioEncodingBitRate(64000)
      device.setOutputFile(output.absolutePath)
      // Native safety limit if the JS timer is stalled.
      device.setMaxDuration(305000)
      device.setMaxFileSize(10L * 1024 * 1024)
      device.setOnErrorListener { _, _, _ -> discard(id) }
      device.setOnInfoListener { _, what, _ ->
        if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED ||
            what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_FILESIZE_REACHED) discard(id)
      }
      device.prepare()
      device.start()
      started = SystemClock.elapsedRealtime()
    } catch (error: Exception) {
      clear()
      throw error
    }
  }

  @Synchronized private fun finish(id: String): Map<String, Any> {
    check(owner == id)
    // Already stopped if the app went to the background meanwhile.
    stopCapture()
    val output = requireNotNull(clip)
    try {
      check(output.length() in 1L..10485760L)
      return mapOf("uri" to Uri.fromFile(output).toString(), "size" to output.length(), "durationMs" to duration)
    } catch (error: Exception) {
      clear()
      throw error
    }
  }

  private var player: MediaPlayer? = null

  private fun stopPreview() {
    val old = player
    player = null
    runCatching { old?.release() }
  }

  @Synchronized private fun monitor(id: String, command: String, seekMs: Int): Map<String, Any> {
    check(owner == id && (!background || command == "sample" || command == "stop"))
    val input = recorder
    if (input != null) {
      check(command == "sample")
      return mapOf("elapsed" to SystemClock.elapsedRealtime() - started,
        "level" to input.maxAmplitude / 32767.0, "playing" to false)
    }
    if (command == "stop") stopPreview()
    if (command == "toggle" || command == "seek") {
      try {
        val audio = player ?: MediaPlayer().also {
          player = it
          it.setDataSource(requireNotNull(clip).absolutePath)
          it.prepare()
        }
        if (command == "seek") audio.seekTo(seekMs.coerceIn(0, audio.duration))
        else if (audio.isPlaying) audio.pause() else audio.start()
      } catch (error: Exception) {
        stopPreview()
        throw error
      }
    }
    return mapOf("elapsed" to (player?.currentPosition ?: 0), "level" to 0.0,
      "playing" to (player?.isPlaying == true))
  }

  override fun definition() = ModuleDefinition {
    Name("AmaniVoice")
    // A clip left behind by a killed process can no longer be reached.
    OnCreate { appContext.reactContext?.let { deleteClips(File(it.cacheDir, "amani-voice")) } }
    AsyncFunction("monitor") { id: String, command: String, ms: Int -> monitor(id, command, ms) }
    AsyncFunction("begin") { id: String -> begin(id) }
    AsyncFunction("finish") { id: String -> finish(id) }
    AsyncFunction("discard") { id: String -> discard(id) }
    OnActivityEntersBackground { suspendCapture() }
    OnActivityEntersForeground { synchronized(this@VoiceModule) { background = false } }
    OnDestroy { clear() }
  }
}
