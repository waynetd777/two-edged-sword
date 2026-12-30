# Two-edged Sword — build, sign and install the app.

APP      := src-tauri/target/release/bundle/macos/Two-edged Sword.app

# The signing certificate is named in signing.local, which is untracked: the name of a keychain
# identity is local to the machine that holds it. Copy signing.local.example and put your own
# self-signed certificate's name in it. Without one the build is signed ad hoc, and macOS asks
# again for permission to read e-Sword's library after every rebuild.
-include signing.local
SIGN_ID  := $(APPLE_SIGNING_IDENTITY)
# "-" is an ad-hoc signature: an empty identity makes the bundler fail instead.
export APPLE_SIGNING_IDENTITY := $(if $(SIGN_ID),$(SIGN_ID),-)
# The notarytool keychain profile make dmg notarises with (tools/dmg/notarise.py), also from signing.local.
export NOTARY_PROFILE

.PHONY: check lint fmt test app install-app dmg release dev icons screenshots tutorials sign-check help core visions site og translate translate-build translate-server translate-deploy

## cargo test + TypeScript type-check.
check:
	cd src-tauri && cargo test --lib
	npx tsc --noEmit -p tsconfig.json
	node --experimental-strip-types tools/sync_test.ts
	python3 tools/i18ncheck.py
	node --experimental-strip-types tools/passage_test.ts
	node --experimental-strip-types tools/marks_test.ts
	node --experimental-strip-types tools/words_test.ts
	node --experimental-strip-types tools/study_test.ts
	node --experimental-strip-types tools/entries_test.ts
	node --experimental-strip-types tools/lang_test.ts
	node --experimental-strip-types tools/bible_test.ts
	node --experimental-strip-types tools/refs_test.ts
	node --experimental-strip-types tools/i18n_test.ts
	node --experimental-strip-types tools/plans_test.ts
	node --experimental-strip-types tools/searching_test.ts
	npx tsc --noEmit -p translate/tsconfig.json
	node --experimental-strip-types tools/translate_test.ts
	node --experimental-strip-types tools/translate_worker_test.ts
	python3 tools/dictcheck.py validate
	python3 tools/faithwords.py check

test: check

PLUGIN := mobile/plugins/tes-native

## Check the code, desktop and phone: rustfmt and clippy (the phone's for iOS too), Prettier and ESLint,
## ruff (the Python tools), SwiftLint (the tools and the phone plugin) and ktlint (the phone plugin). Fails on any warning.
lint:
	node tools/tauri-versions.mjs
	cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings
	cd mobile/src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings
	cd mobile/src-tauri && cargo clippy --target aarch64-apple-ios -- -D warnings
	cd $(PLUGIN) && cargo fmt --check && cargo clippy --all-targets -- -D warnings
	npx prettier --check .
	npx eslint . --max-warnings 0
	ruff check . && ruff format --check .
	swiftlint lint --strict --quiet
	cd $(PLUGIN) && swiftlint lint --strict --quiet && ktlint "android/src/main/**/*.kt"

## Format the Rust, TypeScript, Python, Swift and Kotlin.
fmt:
	cd src-tauri && cargo fmt
	cd mobile/src-tauri && cargo fmt
	cd $(PLUGIN) && cargo fmt
	npx prettier --write .
	ruff format . && ruff check --fix .
	cd $(PLUGIN) && swiftlint --fix --quiet && ktlint -F "android/src/main/**/*.kt"

# Release builds strip the builder's home directory out of the binary (Rust bakes absolute
# paths into panic metadata). Debug builds skip this so `make dev` keeps its incremental cache.
# The remapping is limited to what goes into the binary (--remap-path-scope=object).
RELEASE_RUSTFLAGS := --remap-path-prefix=$(HOME)=/build --remap-path-scope=object
# macOS 27's linker (ld-27037) sometimes writes a library whose string table dyld refuses
# ("mis-aligned LINKEDIT string pool"), so rustc can't load a proc macro it has just built and
# stops with "can't find crate" (E0463). Release builds link with Rust's own lld instead; lld
# can't read the macOS 27 SDK's .tbd files, so it links against the 26.5 SDK when that's there.
LLD_DIR := $(shell rustc --print sysroot)/lib/rustlib/aarch64-apple-darwin/bin/gcc-ld
OLD_SDK := $(wildcard /Library/Developer/CommandLineTools/SDKs/MacOSX26*.sdk)
ifneq ($(OLD_SDK),)
RELEASE_RUSTFLAGS += -Clink-arg=-fuse-ld=lld -Clink-arg=-B$(LLD_DIR)
RELEASE_ENV := SDKROOT=$(lastword $(OLD_SDK))
endif

# Each release build bumps the version once the current one has a release (tools/bump_version.py:
# 1.0.4 → 1.0.5), and gets its own build number, the same on the app (CFBundleVersion) and the
# binary (Settings shows it).
BUILD := $(shell date +%Y%m%d.%H%M%S)

## Bump the version (once the current one has a release) and build the .app, signed with the identity in signing.local when there is one.
app:
	@echo "version $$(python3 tools/bump_version.py), build $(BUILD)"
	TES_BUILD=$(BUILD) $(RELEASE_ENV) RUSTFLAGS="$(RELEASE_RUSTFLAGS)" npm run tauri build -- --config '{"bundle":{"macOS":{"bundleVersion":"$(BUILD)"}}}'
	@if [ -n "$(SIGN_ID)" ]; then \
	  codesign -dv --verbose=2 "$(APP)" 2>&1 | grep -Fx "Authority=$(SIGN_ID)" >/dev/null \
	    && echo "signed with $(SIGN_ID)" \
	    || { echo "WARNING: app is not signed with $(SIGN_ID)"; exit 1; }; \
	else echo "note: no signing.local, so the app is signed ad hoc"; fi

## Pack the built app into the release DMG (src-tauri/target/release/bundle/dmg/), laid out like other Mac installers,
## notarised and stapled with a Developer ID identity (tools/dmg/notarise.py), with the signed update package and latest.json
## the app's updater reads (tools/update_files.py; NOTES="…" is what's new).
dmg:
	@python3 tools/dmg/make_dmg.py
	@python3 tools/dmg/notarise.py
	@python3 tools/update_files.py --notes "$$NOTES"

## Publish a release: make release NOTES="What's new" bumps the version, builds the app and the DMG, commits the bump, pushes,
## creates the GitHub release and installs the app (not with INSTALL=0). DRY_RUN=1 prints the steps (tools/release.py).
release:
	@python3 tools/release.py

## Build and replace /Applications/Two-edged Sword.app.
install-app: app
	@pkill -x TwoEdgedSword 2>/dev/null || true
	@rm -rf "/Applications/Two-edged Sword.app"
	@ditto "$(APP)" "/Applications/Two-edged Sword.app"
	@echo "installed /Applications/Two-edged Sword.app"

## Redraw design/icon.png and the tray template, then regenerate the Tauri icon set.
icons:
	@python3 tools/make_icons.py
	@npx tauri icon design/icon.png >/dev/null
	@rm -rf src-tauri/icons/android src-tauri/icons/ios
	@echo "regenerated src-tauri/icons"

## Retake docs/images/*-light.png and *-dark.png from tools/screenshots/scenes.json.
screenshots:
	@python3 tools/screenshots.py

## Retake the website tutorials' pictures (site/img/tut/*.webp) from tools/screenshots/tutorials/, on the demo home.
tutorials:
	@python3 tools/screenshots.py --tutorials

## Remake the product page's pictures (site/img/*.webp) from the dark screenshots. Needs cwebp (brew install webp).
site:
	@for f in docs/images/*-dark.png; do cwebp -quiet -q 80 -m 6 "$$f" -o "site/img/$$(basename "$$f" -dark.png).webp"; done
	@for f in docs/images/*-dark.webp; do [ -e "$$f" ] || continue; cp "$$f" "site/img/$$(basename "$$f" -dark.webp).webp"; done
	@for f in docs/images/*-dark.mp4; do [ -e "$$f" ] || continue; cp "$$f" "site/img/$$(basename "$$f" -dark.mp4).mp4"; done
	@cp src-tauri/icons/128x128@2x.png site/img/icon.png
	@sips -Z 180 src-tauri/icons/128x128@2x.png --out site/img/icon-180.png >/dev/null

## Render the product page's share card, site/img/og.png (1200×630), from tools/og.html with headless Chrome.
og:
	@"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=1200,630 --virtual-time-budget=5000 --screenshot=site/img/og.png "file://$(CURDIR)/tools/og.html" 2>/dev/null
	@echo "  site/img/og.png"

sign-check:
	@codesign -dv --verbose=2 "/Applications/Two-edged Sword.app" 2>&1 | grep -E "^(Identifier|Authority|Signature|TeamIdentifier)"

## The pictures behind a song's words, one at a time, in Safari (visions.html); uses the dev server if it's running.
visions:
	@python3 tools/visions_verses.py >/dev/null
	@lsof -ti :1430 >/dev/null || (npx vite >/dev/null 2>&1 &) ; for i in $$(seq 60); do curl -sf -o /dev/null http://localhost:1430/ && break; sleep 0.25; done; open -a Safari "http://localhost:1430/visions.html$(if $(v),?v=$(v))"

## The translation page (translate/) at http://localhost:1434: the app in English beside the app in another language.
translate:
	npx vite --config translate/vite.config.ts --open

## The translation page as Cloudflare serves it, in translate/dist.
translate-build:
	npx vite build --config translate/vite.config.ts

## The translation page with its server and a database of its own, at http://localhost:8787. Signing in needs a
## GitHub client secret in translate/.dev.vars, which stays out of the repo: GITHUB_CLIENT_SECRET=...
translate-server: translate-build
	npx wrangler d1 migrations apply translate --local --config translate/wrangler.jsonc
	npx wrangler dev --config translate/wrangler.jsonc --port 8787

## Put the translation page online (translate/wrangler.jsonc). Needs `npx wrangler login` once.
translate-deploy: translate-build
	npx wrangler d1 migrations apply translate --remote --config translate/wrangler.jsonc
	npx wrangler deploy --config translate/wrangler.jsonc

## Check the help: every link in the user guides, and each screen's section, points at a section that exists.
help:
	@python3 tools/helpcheck.py

## Build the modules built into the app (src-tauri/modules/) from public-domain sources.
core:
	@python3 tools/core/build.py

dev:
	@python3 tools/core/build.py --if-missing
	npm run tauri dev
