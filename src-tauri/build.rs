// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

fn main() {
    // SMAppService (src/login_item.rs) lives in ServiceManagement; without this the class is
    // missing at run time and Open at Login stays disabled.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        println!("cargo:rustc-link-lib=framework=ServiceManagement");
    }
    // Linux: sherpa-onnx's static C++ archives need the C++ runtime, which its crate only asks
    // for when it links shared. As a raw linker argument it lands after the archives that need
    // it; as a link-lib directive it would come before them, and --as-needed would drop it.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("linux") {
        println!("cargo:rustc-link-arg=-lstdc++");
    }
    // Windows (MSVC): the app's manifest (version 6 of the common controls, which the dialogs need) is
    // linked into everything this package builds, not only the app as tauri-build does it. Without
    // it the tests' program can't start (STATUS_ENTRYPOINT_NOT_FOUND). It is tauri-build's own
    // manifest, word for word, left out there so the app doesn't get two.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") && std::env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc") {
        let manifest = std::env::current_dir().expect("the build's folder").join("windows-app-manifest.xml");
        println!("cargo:rerun-if-changed={}", manifest.display());
        println!("cargo:rustc-link-arg=/MANIFEST:EMBED");
        println!("cargo:rustc-link-arg=/MANIFESTINPUT:{}", manifest.display());
        let windows = tauri_build::WindowsAttributes::new_without_app_manifest();
        tauri_build::try_build(tauri_build::Attributes::new().windows_attributes(windows)).expect("tauri-build");
        return;
    }
    tauri_build::build()
}
