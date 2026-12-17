package com.amani.voice

import android.app.Dialog
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.view.WindowManager
import android.widget.*
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.concurrent.Executors

class AttachmentModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private val worker = Executors.newSingleThreadExecutor { job -> Thread(job, "AmaniAttachment").apply { isDaemon = true } }
  @Volatile private var foreground = true
  @Volatile private var owner: String? = null
  private var dialog: Dialog? = null
  private var shown: String? = null

  private fun close(key: String?) {
    if (owner == key) owner = null
    main.post { if (shown == key) dialog?.dismiss() }
  }

  private fun open(key: String, mime: String, data: ByteArray) {
    val activity = requireNotNull(appContext.currentActivity)
    check(foreground && data.size in 1..33554432)
    owner = key
    main.post {
      if (!foreground || owner != key || activity.isFinishing || activity.isDestroyed) {
        data.fill(0)
        return@post
      }
      dialog?.dismiss()
      val sheet = Dialog(activity, android.R.style.Theme_Material_Light_NoActionBar_Fullscreen)
      dialog = sheet
      sheet.window?.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
      shown = key
      val layout = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
      val body = FrameLayout(activity)
      val controls = LinearLayout(activity)
      fun button(label: String, action: () -> Unit) = Button(activity).apply {
        text = label
        setOnClickListener { action() }
        controls.addView(this, LinearLayout.LayoutParams(0, -2, 1f))
      }
      button("Fermer") { sheet.dismiss() }
      layout.addView(controls)
      layout.addView(body, LinearLayout.LayoutParams(-1, 0, 1f))
      sheet.setContentView(layout)
      var video: VideoView? = null
      var source: File? = null
      var pdf: PdfRenderer? = null
      fun active() = foreground && owner == key
      fun fail() {
        if (active()) {
          body.removeAllViews()
          body.addView(TextView(activity).apply { text = "Lecture impossible sur cet appareil." })
        }
      }
      sheet.setOnDismissListener {
        if (dialog === sheet) { dialog = null; shown = null }
        if (owner == key) owner = null
        video?.stopPlayback()
        val cleanup = Runnable {
          runCatching { pdf?.close() }
          source?.delete()
          data.fill(0)
        }
        if (!worker.isShutdown) worker.execute(cleanup) else cleanup.run()
      }
      sheet.show()
      body.addView(ProgressBar(activity))
      val image = ImageView(activity).apply { scaleType = ImageView.ScaleType.FIT_CENTER }
      fun picture(bitmap: Bitmap) {
        body.removeAllViews()
        image.setImageBitmap(bitmap)
        body.addView(image)
      }
      worker.execute {
        try {
          if (!active()) return@execute
          when {
            mime == "text/plain" -> {
              check(data.size <= 1048576)
              val value = String(data, Charsets.UTF_8)
              main.post {
                if (active()) {
                  body.removeAllViews()
                  body.addView(ScrollView(activity).apply {
                    addView(TextView(activity).apply { text = value; textSize = 18f; setPadding(24,24,24,24) })
                  })
                }
              }
            }
            mime.startsWith("image/") -> {
              val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
              BitmapFactory.decodeByteArray(data, 0, data.size, opts)
              check(opts.outWidth > 0 && opts.outHeight > 0)
              opts.inJustDecodeBounds = false
              opts.inSampleSize = 1
              while (maxOf(opts.outWidth,opts.outHeight) / opts.inSampleSize > 2048) opts.inSampleSize *= 2
              val bitmap = requireNotNull(BitmapFactory.decodeByteArray(data,0,data.size,opts))
              main.post { if (active()) picture(bitmap) }
            }
            mime == "application/pdf" -> {
              val file = File.createTempFile("amani-doc-", ".pdf", activity.cacheDir)
              source = file
              file.writeBytes(data)
              val fd = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
              file.delete()
              val reader = try { PdfRenderer(fd) } catch (e: Exception) { fd.close(); throw e }
              pdf = reader
              check(reader.pageCount > 0)
              main.post {
                if (active()) {
                  var index = 0
                  lateinit var prev: Button
                  lateinit var next: Button
                  fun page(number: Int) {
                    prev.isEnabled = false
                    next.isEnabled = false
                    worker.execute {
                      try {
                        if (active()) reader.openPage(number).use { p ->
                          val scale = 1800.0 / maxOf(p.width,p.height)
                          val bitmap = Bitmap.createBitmap((p.width*scale).toInt().coerceAtLeast(1),
                            (p.height*scale).toInt().coerceAtLeast(1),Bitmap.Config.ARGB_8888)
                          bitmap.eraseColor(Color.WHITE)
                          p.render(bitmap,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                          main.post {
                            if (active()) {
                              index = number
                              picture(bitmap)
                              prev.isEnabled = index > 0
                              next.isEnabled = index + 1 < reader.pageCount
                              image.contentDescription = "Page ${index+1} sur ${reader.pageCount}"
                            }
                          }
                        }
                      } catch (_: Exception) { main.post { fail() } }
                    }
                  }
                  prev = button("Précédente") { page(index-1) }
                  next = button("Suivante") { page(index+1) }
                  page(0)
                }
              }
            }
            mime.startsWith("video/") -> {
              val file = File.createTempFile("amani-film-", ".video", activity.cacheDir)
              source = file
              file.writeBytes(data)
              main.post {
                if (active()) {
                  val player = VideoView(activity)
                  video = player
                  body.removeAllViews()
                  body.addView(player, FrameLayout.LayoutParams(-1,-1,android.view.Gravity.CENTER))
                  player.setMediaController(MediaController(activity))
                  player.setOnErrorListener { _,_,_ -> fail(); true }
                  player.setOnPreparedListener { if (active()) { file.delete(); player.start() } }
                  player.setVideoPath(file.absolutePath)
                }
              }
            }
            else -> error("unsupported")
          }
        } catch (_: Exception) { main.post { fail() } }
        finally { data.fill(0) }
      }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("AmaniAttachment")
    AsyncFunction("open") { key: String, mime: String, bytes: ByteArray -> open(key,mime,bytes) }
    AsyncFunction("close") { key: String -> close(key) }
    OnActivityEntersBackground { foreground = false; close(owner) }
    OnActivityEntersForeground { foreground = true }
    OnDestroy { foreground = false; close(owner); main.post { worker.shutdown() } }
  }
}
