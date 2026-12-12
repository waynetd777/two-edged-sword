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

/** A title's words, lower case, without a bracketed part ("(Live)", "[feat. …]"). */
private fun words(s: String) =
  s.lowercase().replace(Regex("""[(\[][^)\]]*[)\]]"""), " ").split(Regex("""[^\p{L}\p{N}]+""")).filter { it.isNotEmpty() }

/** How alike two strings are, 0 to 1, by how few letters must change to turn one into the other. */
private fun alike(a: String, b: String): Double {
  if (a.isEmpty() || b.isEmpty()) return 0.0
  var prev = IntArray(b.length + 1) { it }
  for (i in 1..a.length) {
    val cur = IntArray(b.length + 1)
    cur[0] = i
    for (j in 1..b.length) cur[j] = minOf(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + if (a[i - 1] == b[j - 1]) 0 else 1)
    prev = cur
  }
  return 1.0 - prev[b.length].toDouble() / maxOf(a.length, b.length)
}

/** The same title as the library's, allowing for its tags being a little off: the words in another
 *  order ("Lord Reign Me In" for "Lord, Reign in Me") or a slip of spelling. */
private fun likeSong(title: String, want: String): Boolean {
  if (sameSong(title, want)) return true
  val t = words(title)
  val w = words(want)
  return t.isNotEmpty() && (t.sorted() == w.sorted() || alike(t.joinToString(""), w.joinToString("")) >= 0.85)
}

/** The library's artist, allowing for a slip of spelling ("Benton Brown"), also as one of several
 *  ("Vineyard Music & Brenton Brown"). */
private fun likeArtist(found: String, want: String): Boolean {
  val a = normName(found)
  val by = normName(want)
  if (by.isEmpty()) return true
  if (a.isEmpty()) return false
  if (a.contains(by) || by.contains(a)) return true
  return found.split(Regex("""\s*(?:&|,|\band\b|\bfeat\.?|\bft\.?|\bwith\b)\s*""", RegexOption.IGNORE_CASE))
    .any { alike(normName(it), by) >= 0.85 }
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
      val found = args.songs.mapNotNull { s -> storeId(s, args.country) }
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

  /** Apple's search for `term` in the store of `country`: its songs, most relevant first. */
  private fun search(term: String, country: String): List<JSONObject> {
    val q = URLEncoder.encode(term, "UTF-8")
    val c = URL(
      "https://itunes.apple.com/search?term=$q&media=music&entity=song&limit=25&country=$country",
    ).openConnection() as HttpURLConnection
    c.connectTimeout = 10000
    c.readTimeout = 10000
    val body = c.inputStream.bufferedReader().use { it.readText() }
    val results = JSONObject(body).getJSONArray("results")
    return (0 until results.length()).map { results.getJSONObject(it) }.filter { it.has("trackId") }
  }

  /** The song's Apple Music id and Apple's title for it, from the iTunes search. The artist's own version
   *  if it's found, by the title alone if not: a library's tags are often a little off, or name a singer
   *  where Apple names the band. */
  private fun storeId(s: WorshipSongArg, country: String): Pair<String, String>? = try {
    val titled = { r: JSONObject -> likeSong(r.optString("trackName"), s.name) }
    val theirs = { r: JSONObject -> titled(r) && likeArtist(r.optString("artistName"), s.artist) }
    val first = search("${s.name} ${s.artist}", country)
    val hit = first.firstOrNull(theirs) ?: search(s.name, country).let { more ->
      more.firstOrNull(theirs) ?: first.firstOrNull(titled) ?: more.firstOrNull(titled)
    }
    hit?.let { it.optLong("trackId").toString() to it.optString("trackName") }
  } catch (e: Exception) {
    Log.w("tes-native", "Apple Music lookup failed: ${e.message}")
    null
  }
}
