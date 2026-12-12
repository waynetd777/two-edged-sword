// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

fn main() {
    // SMAppService (src/login_item.rs) lives in ServiceManagement; without this the class is
    // missing at run time and Open at Login stays disabled.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        println!("cargo:rustc-link-lib=framework=ServiceManagement");
    }
    // The app exe gets tauri-build's manifest (Common Controls v6 among others), but the unit-test
    // harness gets none — and without it Windows kills it at load with "entry point TaskDialogIndirect
    // not found", because rfd (behind tauri-plugin-dialog) imports that v6 export. Set TES_TEST_MANIFEST=1
    // when running the tests (the Makefile and CI do) to brand the test exe the same way. It is opt-in
    // because the flag reaches every link step, and the app exe must keep tauri-build's manifest alone.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") && std::env::var("TES_TEST_MANIFEST").is_ok() {
        println!("cargo:rustc-link-arg=/MANIFEST:EMBED");
        println!("cargo:rustc-link-arg=/MANIFESTDEPENDENCY:type='win32' name='Microsoft.Windows.Common-Controls' version='6.0.0.0' processorArchitecture='*' publicKeyToken='6595b64144ccf1df' language='*'");
    }
    tauri_build::build()
}
