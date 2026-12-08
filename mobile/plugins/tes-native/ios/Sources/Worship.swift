// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Worship in Quiet time on an iPhone or iPad: the songs the computer chose for the day, played in Music
// (playSongs), and Music's state for the Worship sheet (music).

import MediaPlayer
import Tauri

class WorshipSong: Decodable {
  let name: String
  let artist: String
}

class PlaySongsArgs: Decodable {
  let songs: [WorshipSong]
  /// The Apple Music store's country, from the phone's region ("za").
  let country: String
}

class MusicArgs: Decodable {
  /// "state", "pause", "play", "toggle", "next" or "stop".
  let action: String
}

/// Letters and digits only, lower case, for comparing a song's title or artist.
private func normName(_ s: String) -> String {
  String(s.lowercased().unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) })
}

private func sameSong(_ title: String, _ artist: String, _ want: String, _ by: String) -> Bool {
  let t = normName(title)
  let a = normName(artist)
  return !t.isEmpty && (t.hasPrefix(want) || want.hasPrefix(t)) && (by.isEmpty || a.contains(by) || (!a.isEmpty && by.contains(a)))
}

/// The song in this device's own library, by the artist named.
private func libraryItem(_ s: WorshipSong) -> MPMediaItem? {
  let want = normName(s.name)
  if want.isEmpty { return nil }
  let q = MPMediaQuery.songs()
  q.addFilterPredicate(MPMediaPropertyPredicate(value: s.name, forProperty: MPMediaItemPropertyTitle, comparisonType: .contains))
  let items = (q.items ?? []).filter { sameSong($0.title ?? "", $0.artist ?? "", want, normName(s.artist)) }
  return items.first { normName($0.title ?? "") == want } ?? items.first
}

/// The song's Apple Music id, from the iTunes search: the artist's own version only.
private func storeId(_ s: WorshipSong, _ country: String, _ done: @escaping (String?) -> Void) {
  var c = URLComponents(string: "https://itunes.apple.com/search")!
  c.queryItems = [
    URLQueryItem(name: "term", value: "\(s.name) \(s.artist)"),
    URLQueryItem(name: "media", value: "music"),
    URLQueryItem(name: "entity", value: "song"),
    URLQueryItem(name: "limit", value: "25"),
    URLQueryItem(name: "country", value: country)
  ]
  URLSession.shared.dataTask(with: c.url!) { data, _, _ in
    guard let data = data,
      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
      let results = json["results"] as? [[String: Any]]
    else { return done(nil) }
    let want = normName(s.name)
    let by = normName(s.artist)
    let hit = results.first { r in
      sameSong(r["trackName"] as? String ?? "", r["artistName"] as? String ?? "", want, by) && r["trackId"] != nil
    }
    done((hit?["trackId"] as? NSNumber)?.stringValue)
  }.resume()
}

extension TesNativePlugin {
  /// Worship in Quiet time: the day's songs played in Music, the app staying on screen. Each from this
  /// device's library if it's there, otherwise from Apple Music (which needs a subscription). Asks for
  /// access to Music the first time. Answers how many will play (0: none could).
  @objc public func playSongs(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(PlaySongsArgs.self)
    let go: (MPMediaLibraryAuthorizationStatus) -> Void = { st in
      guard st == .authorized else { return invoke.resolve(["count": 0]) }
      // The library searched off the main thread: a big one takes seconds, and the page can't draw
      // meanwhile (the Worship page and its "Starting" wouldn't show).
      DispatchQueue.global(qos: .userInitiated).async {
        let local = args.songs.map { libraryItem($0) }
        DispatchQueue.main.async {
          let player = MPMusicPlayerController.systemMusicPlayer
          // All in the library: played from it.
          if local.allSatisfy({ $0 != nil }) {
            player.setQueue(with: MPMediaItemCollection(items: local.compactMap { $0 }))
            player.play()
            return invoke.resolve(["count": local.count])
          }
          self.playFromStore(args, local, invoke)
        }
      }
    }
    let st = MPMediaLibrary.authorizationStatus()
    if st == .notDetermined { MPMediaLibrary.requestAuthorization(go) } else { go(st) }
  }

  /// Music, for Worship's page: after `action`, whether it plays, which of the songs (from 0; -1 for
  /// none), how far into it, and the song (for its words and artwork).
  @objc public func music(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(MusicArgs.self)
    DispatchQueue.main.async {
      guard MPMediaLibrary.authorizationStatus() == .authorized else { return invoke.resolve(["state": "stopped", "index": -1, "time": 0]) }
      let player = MPMusicPlayerController.systemMusicPlayer
      switch args.action {
      case "pause", "stop": player.pause()
      case "play": player.play()
      case "next": player.skipToNextItem()
      case "toggle": if player.playbackState == .playing { player.pause() } else { player.play() }
      default: break
      }
      let state: String
      switch player.playbackState {
      case .playing, .seekingForward, .seekingBackward: state = "playing"
      case .paused, .interrupted: state = "paused"
      default: state = "stopped"
      }
      let i = player.indexOfNowPlayingItem
      let time = player.currentPlaybackTime
      let item = player.nowPlayingItem
      invoke.resolve([
        "state": state,
        "index": i == NSNotFound || item == nil ? -1 : i,
        "time": time.isFinite ? time : 0,
        "length": item?.playbackDuration ?? 0,
        "name": item?.title ?? "",
        "artist": item?.artist ?? "",
        "album": item?.albumTitle ?? "",
        "bpm": item?.beatsPerMinute ?? 0
      ])
    }
  }

  /// The songs by their Apple Music ids (a library song's own, or looked up), in their order; what the
  /// library has if Apple Music can't play them (no subscription, most likely).
  private func playFromStore(_ args: PlaySongsArgs, _ local: [MPMediaItem?], _ invoke: Invoke) {
    let player = MPMusicPlayerController.systemMusicPlayer
    var ids = [String?](repeating: nil, count: args.songs.count)
    let group = DispatchGroup()
    for (i, s) in args.songs.enumerated() {
      if let id = local[i]?.playbackStoreID, !id.isEmpty, id != "0" {
        ids[i] = id
        continue
      }
      group.enter()
      storeId(s, args.country) { id in
        DispatchQueue.main.async {
          ids[i] = id
          group.leave()
        }
      }
    }
    group.notify(queue: .main) {
      let found = ids.compactMap { $0 }
      let fromLibrary = local.compactMap { $0 }
      let playLibrary: () -> Void = {
        if fromLibrary.isEmpty { return invoke.resolve(["count": 0]) }
        player.setQueue(with: MPMediaItemCollection(items: fromLibrary))
        player.play()
        invoke.resolve(["count": fromLibrary.count])
      }
      if found.isEmpty { return playLibrary() }
      player.setQueue(with: found)
      player.prepareToPlay { err in
        DispatchQueue.main.async {
          if let err = err {
            // No subscription, most likely: what the library has, then.
            NSLog("tes-native: Apple Music couldn't play the songs: %@", "\(err)")
            return playLibrary()
          }
          player.play()
          invoke.resolve(["count": found.count])
        }
      }
    }
  }
}
