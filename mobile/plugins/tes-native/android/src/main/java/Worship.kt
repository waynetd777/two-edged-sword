// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

package com.wayned.tes.plugin

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.service.notification.NotificationListenerService
import android.util.Log
import app.tauri.annotation.InvokeArg
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Notification access, given once in Android's settings, lets the app see Apple Music's player (as
 *  Songloft does): Worship asks it to play the day's songs. Nothing is read from the notifications. */
class MediaListener : NotificationListenerService()

@InvokeArg
class WorshipSongArg {
  var name: String = ""
  var artist: String = ""
}

@InvokeArg
class PlaySongsArgs {
  var songs: Array<WorshipSongArg> = arrayOf()

  /** The Apple Music store's country, from the phone's region ("za"). */
  var country: String = "us"
}

@InvokeArg
class MusicArgs {
  /** "state", "pause", "play", "toggle", "next" or "stop". */
  var action: String = "state"
}

/** Letters and digits only, lower case, for comparing a song's title or artist. */
private fun normName(s: String) = s.lowercase().filter { it.isLetterOrDigit() }

private fun sameSong(title: String, want: String): Boolean {
  val t = normName(title)
  val w = normName(want)
  return t.isNotEmpty() && w.isNotEmpty() && (t.startsWith(w) || w.startsWith(t))
}

/**
 * Worship in Quiet time on Android: the songs the computer chose for the day, played one after another
 * in Apple Music through its player (its media session), the one way another app can start a song there:
 * by its catalogue id. Each song's id is looked up in Apple's public iTunes search. When one has played
 * (Apple Music goes on to something else, or stops), the next is started; after the last, it pauses.
 */
class WorshipPlayer(private val activity: Activity) {
  private val pkg = "com.apple.android.music"
  private val main = Handler(Looper.getMainLooper())
  private var ids: List<String> = emptyList()
  private var names: List<String> = emptyList()
  private var index = -1
  private var finished = true

  /** The song now asked for has been seen playing: its end can be told from then. */
  private var started = false
  private var controller: MediaController? = null

  private fun sessions() = activity.getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager

  private fun me() = ComponentName(activity, MediaListener::class.java)

  private fun player(): MediaController? = try {
    sessions().getActiveSessions(me()).firstOrNull { it.packageName == pkg }
  } catch (e: SecurityException) {
    null
  }

  /** Whether the app has notification access, so it can start songs in Apple Music. */
  fun access(): Boolean = try {
    sessions().getActiveSessions(me())
    true
  } catch (e: SecurityException) {
    false
  }

  /** Android's notification access settings, to give it. */
  fun askAccess() {
    activity.startActivity(Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  /** Starts the songs; `done` is told how many will play, and why none when none: "access" (no
   *  notification access), "none" (not found in Apple Music) or "app" (Apple Music didn't start). */
  fun play(args: PlaySongsArgs, done: (Int, String) -> Unit) {
    if (!access()) return done(0, "access")
    Thread {
      val found = args.songs.mapNotNull { s -> storeId(s, args.country)?.let { it to s.name } }
      main.post {
        if (found.isEmpty()) return@post done(0, "none")
        ids = found.map { it.first }
        names = found.map { it.second }
        finished = false
        start(0) { ok -> done(if (ok) ids.size else 0, if (ok) "" else "app") }
      }
    }.start()
  }

  private fun start(i: Int, done: (Boolean) -> Unit = {}) {
    index = i
    started = false
    val id = ids[i]
    val p = player()
    if (p != null) {
      attach(p)
      p.transportControls.playFromMediaId(id, Bundle())
      return done(true)
    }
    // Apple Music isn't running: the song's page opened in it so its player starts, then back here.
    try {
      activity.startActivity(
        Intent(Intent.ACTION_VIEW, Uri.parse("https://music.apple.com/song/$id")).setPackage(pkg).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    } catch (e: ActivityNotFoundException) {
      return done(false)
    }

    fun wait(left: Int) {
      val q = player()
      if (q != null) {
        main.postDelayed({
          attach(q)
          q.transportControls.playFromMediaId(id, Bundle())
          activity.packageManager.getLaunchIntentForPackage(activity.packageName)?.let {
            activity.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT))
          }
          done(true)
        }, 800)
      } else if (left > 0) {
        main.postDelayed({ wait(left - 1) }, 500)
      } else {
        done(false)
      }
    }
    main.post { wait(20) }
  }

  private val watch =
    object : MediaController.Callback() {
      override fun onPlaybackStateChanged(state: PlaybackState?) = check()

      override fun onMetadataChanged(metadata: MediaMetadata?) = check()
    }

  private fun attach(p: MediaController) {
    if (controller?.sessionToken == p.sessionToken) return
    controller?.unregisterCallback(watch)
    p.registerCallback(watch, main)
    controller = p
  }

  /** The song asked for has played: Apple Music has gone on to another, or stopped. Then the next. */
  private fun check() {
    val p = controller ?: return
    if (finished || index < 0) return
    val title = p.metadata?.getString(MediaMetadata.METADATA_KEY_TITLE) ?: ""
    val state = p.playbackState?.state
    val ours = sameSong(title, names[index])
    if (ours && state == PlaybackState.STATE_PLAYING) started = true
    val over = started && ((!ours && title.isNotEmpty()) || state == PlaybackState.STATE_STOPPED)
    if (!over) return
    if (index + 1 < ids.size) {
      start(index + 1)
    } else {
      finished = true
      p.transportControls.pause()
    }
  }

  /** Apple Music after `action`, as the page wants it: whether it plays ("stopped" once the songs are
   *  done), which of them (from 0), how far into it, and the song (for its words and artwork). */
  fun music(action: String): Map<String, Any> {
    val p = controller ?: player()
    when (action) {
      "pause" -> p?.transportControls?.pause()

      "play" -> p?.transportControls?.play()

      "toggle" -> if (p?.playbackState?.state == PlaybackState.STATE_PLAYING) p.transportControls.pause() else p?.transportControls?.play()

      "next" -> {
        if (!finished && index + 1 < ids.size) start(index + 1)
      }

      "stop" -> {
        finished = true
        p?.transportControls?.pause()
      }
    }
    val st = p?.playbackState
    val playing = st?.state == PlaybackState.STATE_PLAYING || st?.state == PlaybackState.STATE_BUFFERING
    val state = if (finished && index >= 0) {
      "stopped"
    } else if (playing) {
      "playing"
    } else if (p != null && index >= 0) {
      "paused"
    } else {
      "stopped"
    }
    var pos = (st?.position ?: 0L).toDouble()
    if (st != null && st.state == PlaybackState.STATE_PLAYING && st.lastPositionUpdateTime > 0) {
      pos += (SystemClock.elapsedRealtime() - st.lastPositionUpdateTime) * st.playbackSpeed
    }
    val m = p?.metadata
    return mapOf(
      "state" to state,
      "index" to index,
      "time" to pos / 1000.0,
      "length" to (m?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L) / 1000.0,
      "name" to (m?.getString(MediaMetadata.METADATA_KEY_TITLE) ?: ""),
      "artist" to (m?.getString(MediaMetadata.METADATA_KEY_ARTIST) ?: ""),
      "album" to (m?.getString(MediaMetadata.METADATA_KEY_ALBUM) ?: ""),
      "bpm" to 0,
    )
  }

  /** The song's Apple Music id, from the iTunes search: the artist's own version only. */
  private fun storeId(s: WorshipSongArg, country: String): String? = try {
    val q = URLEncoder.encode("${s.name} ${s.artist}", "UTF-8")
    val c = URL(
      "https://itunes.apple.com/search?term=$q&media=music&entity=song&limit=25&country=$country",
    ).openConnection() as HttpURLConnection
    c.connectTimeout = 10000
    c.readTimeout = 10000
    val body = c.inputStream.bufferedReader().use { it.readText() }
    val results = JSONObject(body).getJSONArray("results")
    val by = normName(s.artist)
    (0 until results.length())
      .map { results.getJSONObject(it) }
      .firstOrNull { r ->
        val a = normName(r.optString("artistName"))
        sameSong(r.optString("trackName"), s.name) && r.has("trackId") &&
          (by.isEmpty() || a.contains(by) || (a.isNotEmpty() && by.contains(a)))
      }?.optLong("trackId")
      ?.toString()
  } catch (e: Exception) {
    Log.w("tes-native", "Apple Music lookup failed: ${e.message}")
    null
  }
}
