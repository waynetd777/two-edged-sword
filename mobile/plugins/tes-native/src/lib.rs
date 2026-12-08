// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! The phone app's native side: Swift on iOS (`ios/`), Kotlin on Android (`android/`). The iPhone stays upright except while a picture is
//! open full screen (allow_rotation); reading aloud with iOS's own voices, which carries on with the screen
//! locked (speak and the rest, with "speech" events for each word); a web page shown full
//! screen over the app (open_web). Elsewhere the commands do nothing.

use tauri::plugin::{Builder, TauriPlugin};
use tauri::{command, AppHandle, Runtime};

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_tes_native);

#[cfg(mobile)]
struct Native<R: Runtime>(tauri::plugin::PluginHandle<R>);

#[derive(serde::Serialize)]
struct Rotation {
    allow: bool,
}

/// Lets the phone turn (a picture is open), or turns it back upright and keeps it there.
#[command]
async fn allow_rotation<R: Runtime>(app: AppHandle<R>, allow: bool) -> Result<(), String> {
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<()>("allowRotation", Rotation { allow }).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = (app, Rotation { allow });
        Ok(())
    }
}

/// One stretch of text to read, with the app's id for it (a verse number).
#[derive(serde::Serialize, serde::Deserialize)]
struct Item {
    id: i64,
    text: String,
    /// "he", "el" or "la" for a verse in Hebrew, Greek or Latin, read in that language's voice; none for English.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    lang: Option<String>,
}

#[derive(serde::Serialize)]
struct Speak {
    items: Vec<Item>,
    /// 1 = iOS's normal pace; 0.5 to 2.
    rate: f64,
    /// For the lock screen: "1 John 1".
    title: String,
    /// A voice's identifier (from voices), or none for the best English one installed.
    voice: Option<String>,
    /// The sleep timer's end, in ms since the epoch: the reading stops then, natively, as the page sleeps
    /// with the screen locked.
    #[serde(rename = "stopAt")]
    stop_at: Option<f64>,
}

#[derive(serde::Serialize)]
struct Sleep {
    #[serde(rename = "stopAt")]
    stop_at: Option<f64>,
}

/// The phone's English voices: identifier, name, language and quality.
#[command]
async fn voices<R: Runtime>(app: AppHandle<R>) -> Result<serde_json::Value, String> {
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("voices", ()).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = app;
        Ok(serde_json::json!({ "voices": [] }))
    }
}

/// Reads `items` aloud one after another, replacing anything being read.
#[command]
async fn speak<R: Runtime>(
    app: AppHandle<R>,
    items: Vec<Item>,
    rate: f64,
    title: String,
    voice: Option<String>,
    stop_at: Option<f64>,
) -> Result<(), String> {
    native(&app, "speak", Speak { items, rate, title, voice, stop_at })
}

/// The sleep timer changed while reading: when to stop (ms since the epoch), or none.
#[command]
async fn speech_sleep<R: Runtime>(app: AppHandle<R>, stop_at: Option<f64>) -> Result<(), String> {
    native(&app, "speechSleep", Sleep { stop_at })
}

#[command]
async fn speech_pause<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    native(&app, "speechPause", ())
}

#[command]
async fn speech_resume<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    native(&app, "speechResume", ())
}

#[command]
async fn speech_stop<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    native(&app, "speechStop", ())
}

fn native<R: Runtime, A: serde::Serialize>(app: &AppHandle<R>, method: &str, args: A) -> Result<(), String> {
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<()>(method, args).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = (app, method, args);
        Err("reading aloud isn't on this platform yet".into())
    }
}

#[derive(serde::Serialize)]
struct Say {
    word: String,
    /// "he" or "el": the word's language.
    lang: String,
    /// Its pronunciation in English letters, said when the phone has no voice for the language.
    pron: String,
}

#[derive(serde::Serialize)]
struct Lang {
    lang: String,
}

/// Whether the phone has a voice for "he", "el" or "la" (Italian): { has, download }, download being
/// that one is listed but not yet downloaded (Android).
#[command]
async fn voice_for<R: Runtime>(app: AppHandle<R>, lang: String) -> Result<serde_json::Value, String> {
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("voiceFor", Lang { lang }).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = (app, Lang { lang });
        Ok(serde_json::json!({ "has": true, "download": false }))
    }
}

/// Android: the phone's text-to-speech settings, to add a voice.
#[command]
async fn speech_settings<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    native(&app, "speechSettings", ())
}

/// Says one original-language word, apart from Listen (which carries on).
#[command]
async fn say<R: Runtime>(app: AppHandle<R>, word: String, lang: String, pron: String) -> Result<(), String> {
    native(&app, "say", Say { word, lang, pron })
}

/// A light tap felt in the hand, for a button or a word tapped.
#[command]
async fn tap<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    native(&app, "tap", ())
}

/// The page's own opening screen has drawn: the launch screen's logo, kept over the web view until
/// then so no blank screen shows between the two, can go.
#[command]
async fn splash_drawn<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    native(&app, "splashDrawn", ())
}

/// Android: where the bundled modules were copied out of the APK, once they have been.
#[command]
async fn bundled_dir<R: Runtime>(app: AppHandle<R>) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("bundledDir", ()).map_err(|e| e.to_string());
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Ok(serde_json::json!({}))
    }
}

/// Android: the folder a module opened in the app is copied to, to be taken into the library.
#[command]
async fn inbox_dir<R: Runtime>(app: AppHandle<R>) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("inboxDir", ()).map_err(|e| e.to_string());
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Ok(serde_json::json!({}))
    }
}

/// Computers with the desktop app open on this Wi-Fi, found over Bonjour (`_tes-sync._tcp`) for a few
/// seconds: each one's name, address and port.
#[command]
async fn discover<R: Runtime>(app: AppHandle<R>) -> Result<serde_json::Value, String> {
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("discover", ()).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = app;
        Ok(serde_json::json!([]))
    }
}

/// The Library's Add from Files: the system's file picker; what's chosen waits in the Inbox to be taken in.
#[command]
async fn pick_modules<R: Runtime>(app: AppHandle<R>) -> Result<serde_json::Value, String> {
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("pickModules", ()).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = app;
        Ok(serde_json::json!({ "count": 0 }))
    }
}

/// The desktop's script for a devotional's own window, which inverts the page to look dark: one copy for both.
const DARK_PAGE: &str = include_str!("../../../../src-tauri/src/dark_page.js");

#[derive(serde::Serialize)]
struct Web {
    url: String,
    title: String,
    /// The app is dark: the view is black while the page loads, with a dark bar.
    black: bool,
    /// dark_page.js, run at the start of every page and frame, when the page is to be shown dark.
    script: Option<String>,
}

/// A devotional that won't be framed in the app (X-Frame-Options, frame-ancestors), shown full screen
/// over it instead, with a bar of its own and Done; open_web on the desktop opens a window. `dark`
/// inverts the page; `black` is the app's dark theme, for the view around a page left as it is.
#[command]
async fn open_web<R: Runtime>(app: AppHandle<R>, url: String, title: String, dark: bool, black: bool) -> Result<(), String> {
    let parsed: tauri::Url = url.parse().map_err(|e| format!("bad address: {e}"))?;
    if parsed.scheme() != "https" {
        return Err("only https pages can be opened".into());
    }
    let web = Web { url, title, black: black || dark, script: dark.then(|| DARK_PAGE.to_string()) };
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<()>("openWeb", web).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = (app, web);
        Err("the desktop opens these in a window of their own".into())
    }
}

#[derive(serde::Serialize)]
struct Awake {
    on: bool,
}

/// Keeps the screen on (Read or Quiet time in front, and in use), or lets it sleep again. Android only:
/// elsewhere it does nothing.
#[command]
async fn keep_awake<R: Runtime>(app: AppHandle<R>, on: bool) -> Result<(), String> {
    #[cfg(target_os = "android")]
    return native(&app, "keepAwake", Awake { on });
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, Awake { on });
        Ok(())
    }
}

#[derive(serde::Serialize, serde::Deserialize)]
struct WorshipSong {
    name: String,
    artist: String,
}

#[derive(serde::Serialize)]
struct PlaySongs {
    songs: Vec<WorshipSong>,
    country: String,
}

/// Worship in Quiet time: the day's songs played in Music (iPhone and iPad) or Apple Music (Android).
/// Answers `{ count, reason }`: how many will play, and on Android why none ("access", "none", "app").
#[command]
async fn play_songs<R: Runtime>(app: AppHandle<R>, songs: Vec<WorshipSong>, country: String) -> Result<serde_json::Value, String> {
    let args = PlaySongs { songs, country };
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("playSongs", args).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = (app, args);
        Ok(serde_json::json!({ "count": 0, "reason": "none" }))
    }
}

#[derive(serde::Serialize)]
struct Music {
    action: String,
}

/// Music (or Apple Music on Android) after `action` ("state", "pause", "play", "toggle", "stop"):
/// `{ state, index, time, length, name, artist, album, bpm }`.
#[command]
async fn music<R: Runtime>(app: AppHandle<R>, action: String) -> Result<serde_json::Value, String> {
    let args = Music { action };
    #[cfg(mobile)]
    {
        use tauri::Manager;
        return app.state::<Native<R>>().0.run_mobile_plugin::<serde_json::Value>("music", args).map_err(|e| e.to_string());
    }
    #[cfg(not(mobile))]
    {
        let _ = (app, args);
        Ok(serde_json::json!({ "state": "stopped", "index": -1, "time": 0, "length": 0 }))
    }
}

/// Android's notification access settings, for Worship to start songs in Apple Music.
#[command]
async fn ask_music_access<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    #[cfg(target_os = "android")]
    return native(&app, "askMusicAccess", ());
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Ok(())
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("tes-native")
        .invoke_handler(tauri::generate_handler![
            allow_rotation,
            voice_for,
            speech_settings,
            speak,
            speech_pause,
            speech_resume,
            speech_stop,
            speech_sleep,
            voices,
            bundled_dir,
            inbox_dir,
            pick_modules,
            discover,
            say,
            tap,
            splash_drawn,
            open_web,
            keep_awake,
            play_songs,
            music,
            ask_music_access
        ])
        .setup(|_app, _api| {
            #[cfg(target_os = "ios")]
            {
                use tauri::Manager;
                let handle = _api.register_ios_plugin(init_plugin_tes_native)?;
                _app.manage(Native(handle));
            }
            #[cfg(target_os = "android")]
            {
                use tauri::Manager;
                let handle = _api.register_android_plugin("com.wayned.tes.plugin", "TesNativePlugin")?;
                _app.manage(Native(handle));
            }
            Ok(())
        })
        .build()
}
