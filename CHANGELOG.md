# Changelog

Generated from the commits (`scripts/release`), do not edit by hand.

## [0.5.0](https://github.com/Leaced/hub-app/compare/v0.4.0...v0.5.0) (2026-12-29)

### Features

* **home:** welcome page with streams, texts and upcoming talks like in the Hub ([f1355b3](https://github.com/Leaced/hub-app/commit/f1355b3c2c4b3b92cab6a9bfd95fb07bcfcc932e))
* **menu:** settings as a gear icon at the top of the side menu ([b774ad1](https://github.com/Leaced/hub-app/commit/b774ad18d58cfe385568c56f49a2f6fd780671e6))

### Bug Fixes

* **menu:** keep "My Congress" with the own schedule like in the Hub ([f3bca8d](https://github.com/Leaced/hub-app/commit/f3bca8d92a492ec8354adb9b6de2553f51997eb2))
* **menu:** fallback menu without fixed links to Congress pages ([4bc791e](https://github.com/Leaced/hub-app/commit/4bc791ea81a56d2f703621a229ed894e670ca609))
* **menu:** remove hard-coded Streams and Recordings links ([0dba5f6](https://github.com/Leaced/hub-app/commit/0dba5f62dd314f9b73d5f57817693575a06f6c63))
* **exchanges:** keep the category on the entry page ([a2fd896](https://github.com/Leaced/hub-app/commit/a2fd896db3e754f029c3d155b44b0e8dc1a04ff6))

### Code Refactoring

* **ui:** shared styles with consistent spacing and fields, all colours from the theme ([f918a49](https://github.com/Leaced/hub-app/commit/f918a494202c0865d2975c974bc78fec08fef0a1))
* **tags:** move tags below text and links, reduce spacing ([99df841](https://github.com/Leaced/hub-app/commit/99df841ccae01f6ef57374332bd0c79a9d19e0e1))
* **exchanges:** show up to nine lines of text per entry in the list ([83196e5](https://github.com/Leaced/hub-app/commit/83196e50cfb2de506c61e4056b2e9dff87cd534f))

### Documentation

* mention shared styles in the development guide ([ba75d65](https://github.com/Leaced/hub-app/commit/ba75d6575bc979892f07622f59f5dc9a77d544a7))
* changelog, release notes and README in English ([f1d8c0e](https://github.com/Leaced/hub-app/commit/f1d8c0e9caac00168c815a7567cc8ff77459052a))

### Tests

* keep only tests for errors and security, run them in one environment ([77df94e](https://github.com/Leaced/hub-app/commit/77df94ef2e2938fe7a79ee4516f6911b1bc9c14b))

### Continuous Integration

* conventional changelog sections, show the full changelog in F-Droid ([4c9b4d0](https://github.com/Leaced/hub-app/commit/4c9b4d0554e9393527806374d2ab095608122ac9))

## [0.4.0](https://github.com/Leaced/hub-app/compare/v0.3.0...v0.4.0) (2026-12-29)

### Features

* **exchanges:** multi-select filters with counts per type and category, detail page per entry ([e057f07](https://github.com/Leaced/hub-app/commit/e057f07ddc2a6e85cea73aeeb83cf71142801add))

### Continuous Integration

* version number from semantic-release, changelog from commits ([2d6686d](https://github.com/Leaced/hub-app/commit/2d6686d5a2841676590b8cd95a0577e4094c88a3))

## [0.3.0](https://github.com/Leaced/hub-app/compare/v0.2.2...v0.3.0) (2026-12-29)

### Features

* assemblies with contacts, habitat, projects, rooms and events; tags are links ([1ceb6ae](https://github.com/Leaced/hub-app/commit/1ceb6ae2e304b7d718453622f9d2bac5cfe49a9b))
* undo for removed favourites ([dc29539](https://github.com/Leaced/hub-app/commit/dc295397fa5fa2b4415dfbe612cbeb9bda07c9b4))

### Miscellaneous Chores

* change license from MIT to EUPL 1.2 ([172118e](https://github.com/Leaced/hub-app/commit/172118eabcf34a5da45672f6b3493c2a2ed5faa0))

## [0.2.2](https://github.com/Leaced/hub-app/compare/v0.2.1...v0.2.2) (2026-12-27)

### Features

* 40C3 theme from the Hub source code ([dad7c1e](https://github.com/Leaced/hub-app/commit/dad7c1eb9ef85ffb6de0a07edb6c5be1f28052ce))
* use Hub themes unmodified ([ff6f747](https://github.com/Leaced/hub-app/commit/ff6f74773ca16ace676a1c6d0c92e5e565791f32))

### Code Refactoring

* settings without explanations and status texts ([7627665](https://github.com/Leaced/hub-app/commit/76276653dd81027f38ea94ce66f0238fd036ecb1))
* removed the camera app hint from badges ([68ec51f](https://github.com/Leaced/hub-app/commit/68ec51fb4d30d04988f7eb796e0683b685d4df7e))

## [0.2.1](https://github.com/Leaced/hub-app/compare/v0.2.0...v0.2.1) (2026-12-27)

### Code Refactoring

* login only with a pasted API token, removed the built-in web view for Hub pages ([291a07d](https://github.com/Leaced/hub-app/commit/291a07d6b6aeb6ec12ee801abd8a9a61bad92452))

## 0.2.0 (2026-12-27)

### ⚠ BREAKING CHANGES

* menu like in the Hub (conference, visitors, my congress) ([f345618](https://github.com/Leaced/hub-app/commit/f3456180b8edc2c4456dc832bd2b7c4462ddbd6f))
* setup dialog, token per event, system language ([228fb87](https://github.com/Leaced/hub-app/commit/228fb8702db35ae71ea4b071304328b9033f8893))

### Features

* profiles, translations, exchanges, badge pages, encrypted token storage ([906bab1](https://github.com/Leaced/hub-app/commit/906bab1712df01d2244aa6ce04aef1329145c308))
* badge QR codes from camera apps open the app ([3cf5ce1](https://github.com/Leaced/hub-app/commit/3cf5ce154073ddd89ad29b88b169fe4cb1ea3ee5))
* event page like in the Hub, linked speakers, report ([35022cc](https://github.com/Leaced/hub-app/commit/35022cc01695efca6f09848ecf2810f4f8b734d9))
* actions in the top bar, share, links open in a browser tab ([bfd4790](https://github.com/Leaced/hub-app/commit/bfd479030a302570a8b47c18059db8f12ff37099))
* calendar with whole columns, language and track in tiles ([1fe9cd0](https://github.com/Leaced/hub-app/commit/1fe9cd00243df4439a84ac6ef8a61379fd69a8e7))
* reworked updates, schedule changes, streams and links ([220ee9f](https://github.com/Leaced/hub-app/commit/220ee9f436f74b5fedfcba88fc5eb453c81fad78))
* theme based on the real 40C3 Hub, project list with filters ([b080819](https://github.com/Leaced/hub-app/commit/b08081972cffc968d62ec0165af4b398cdc3bf16))
* import favourites from EventFahrplan ([5ac40ab](https://github.com/Leaced/hub-app/commit/5ac40abdefde9bfae04ec5604ad9660fee3a278d))
* keep scroll position when going back, open places in c3nav, Lightning Talks like in the Hub ([54692ff](https://github.com/Leaced/hub-app/commit/54692ff178599d3fcc74cb796023f7c83545f6bb))
* page with schedule changes, popup on launch, notifications lead there ([bc41cfb](https://github.com/Leaced/hub-app/commit/bc41cfbfc95a7af9db6be190085717fc7b9ea8c9))
* merge schedule and events, calendar, filter menu, titles only in the top bar ([3fbec4d](https://github.com/Leaced/hub-app/commit/3fbec4d938b11f2438fc843b5344ee64dad2ce51))
* menu and pages like in the 40C3 Hub ([e4fa557](https://github.com/Leaced/hub-app/commit/e4fa557c610b2b3ba64dc39b16e7a1318d5f06f9))
* 40C3 theme like in the Hub, plus a variant with a proportional font ([30d88ae](https://github.com/Leaced/hub-app/commit/30d88ae1ff78432935b50529ca7e945d4542f428))
* read the wiki natively ([0622e6e](https://github.com/Leaced/hub-app/commit/0622e6eec5d89f16ceea24299aa4718df5ce36be))
* native badge management ([a5cc61d](https://github.com/Leaced/hub-app/commit/a5cc61d51d6890751222a1c69c48e6e6f5de90eb))
* menu and start page directly from the Hub ([391eaf1](https://github.com/Leaced/hub-app/commit/391eaf185de134e88c324de3c433af80a691f534))
* native streams and recordings ([3d95d32](https://github.com/Leaced/hub-app/commit/3d95d324f011b4022571669c98f72d32d5d003af))
* content of the Hub start page on the welcome page ([81ad8a4](https://github.com/Leaced/hub-app/commit/81ad8a4025e6e08a068069bfae31ab469c6fa1ee))
* step-by-step setup with automatic token transfer, back button in the Hub theme ([3a790aa](https://github.com/Leaced/hub-app/commit/3a790aa33586a87a96f8f6381b1a2f8a1b23b448))
* orange 40C3 accent colour like in the logo ([7b1f685](https://github.com/Leaced/hub-app/commit/7b1f6855de96a0d6a22c0612d7833d83428fa35c))
* native own profile, account menu like in the Hub, recipient suggestions ([198a9df](https://github.com/Leaced/hub-app/commit/198a9dfeeae33d90fa8c7feec2f7b957b0987447))
* login by token, custom events, menu based on Hub features, error reports ([2ec1eeb](https://github.com/Leaced/hub-app/commit/2ec1eeb78a51e317d2b16eff3eb19bb0b24dd547))
* background check for self-organized sessions and messages, notifications section ([139a01c](https://github.com/Leaced/hub-app/commit/139a01cfbb9c4b323f774cc4cebf15cae949a94d))
* native messages and profiles ([3d56a8f](https://github.com/Leaced/hub-app/commit/3d56a8f2d5a7c1bedf0579e8d0bbd949507042c5))
* native projects, favourites for assemblies and projects ([376d63e](https://github.com/Leaced/hub-app/commit/376d63e2be48d47ae006ab0b454204e508d2b339))
* schedule extended by the events API, native rooms ([80b2e69](https://github.com/Leaced/hub-app/commit/80b2e692a7c8658694ea6f5b44169697f4a6ed15))
* logo from /conference, metanav, rooms and tracks; theme with two accents ([f3438bf](https://github.com/Leaced/hub-app/commit/f3438bf020d18e9caf7a5484cff7fb3c00351285))
* menu like in the Hub (conference, visitors, my congress) ([f345618](https://github.com/Leaced/hub-app/commit/f3456180b8edc2c4456dc832bd2b7c4462ddbd6f))
* setup dialog, token per event, system language ([228fb87](https://github.com/Leaced/hub-app/commit/228fb8702db35ae71ea4b071304328b9033f8893))
* reminders and notifications for schedule changes ([2ca33d7](https://github.com/Leaced/hub-app/commit/2ca33d7a1bc2bb0490fa30d710dd6c30ad7d711f))
* sync favourites with the Hub ([30ee0a1](https://github.com/Leaced/hub-app/commit/30ee0a11f6dd1041cc114fe71e53fa9c687b5091))
* Hub tiles and search in the side menu ([3dbff28](https://github.com/Leaced/hub-app/commit/3dbff2839d0c17e14b4170ed5c4306c39bc0adcc))
* native offline schedule ([2b558d4](https://github.com/Leaced/hub-app/commit/2b558d445f23533e4647a4aa97162015a1ef37e6))
* use the Android system font size ([3f02827](https://github.com/Leaced/hub-app/commit/3f028275331f21b67bfc5d09bed72bea31813648))
* improve accessibility ([123a12e](https://github.com/Leaced/hub-app/commit/123a12ecd7e5705a8fdb996fa9ba8ea250d7954f))
* load events and menu entries remotely ([fdc21f8](https://github.com/Leaced/hub-app/commit/fdc21f885a110b4c539bf9d7649c23770daf9164))
* side menu, 40C3 theme, built-in QR scanner, loading animation ([df8f8e0](https://github.com/Leaced/hub-app/commit/df8f8e0a0c4c506b720e055d56b3ec08a81a54e1))

### Bug Fixes

* status bar stays readable with a light system theme ([f4e0521](https://github.com/Leaced/hub-app/commit/f4e052125e47cee67493e5cb76c9114c9e2ad3f2))
* known events are no longer reported as new ([31ca058](https://github.com/Leaced/hub-app/commit/31ca05877d775eef92ffbca94298255fc6bdfc20))
* pages fit every screen width ([8dccc7a](https://github.com/Leaced/hub-app/commit/8dccc7ae33bdb41445527358560f783c4b6646eb))
* links on projects, assemblies and rooms open again ([3b70ca0](https://github.com/Leaced/hub-app/commit/3b70ca07b010787eb7cbbf697d9d6cd360145128))
* calendar scrolls with momentum again, position is kept when switching views ([5a28d1c](https://github.com/Leaced/hub-app/commit/5a28d1c4e67c47e3a0a948a086d03a2cbd44735d))
* import guide recommends the text export from EventFahrplan ([0acbd3c](https://github.com/Leaced/hub-app/commit/0acbd3c177366714edb796c517c4f346b9e9409a))
* show the changes popup only once and only after the update ([b54025c](https://github.com/Leaced/hub-app/commit/b54025c6102a66e6a6a6586b724b12e7617e8cf3))
* schedule crash with duplicate room names ([c72042f](https://github.com/Leaced/hub-app/commit/c72042f20ff387b162265c1b40ae7369ee66e3cf))
* do not report removed favourites as changed ([a189e90](https://github.com/Leaced/hub-app/commit/a189e9083de9aec34d11da0b7c7a52cebaed159d))
* read wiki pages with the new page layout, keep the Hub login ([35bbe5c](https://github.com/Leaced/hub-app/commit/35bbe5c2221d5d14a2f90ddd4664298e53635883))
* settings crash with account data without a profile ([25e6877](https://github.com/Leaced/hub-app/commit/25e687751492825aaac5171fb7b426d85c1b127d))
* time limit for all network requests, large data without deep reactivity ([08baf5f](https://github.com/Leaced/hub-app/commit/08baf5f5a176804456b487db2a6843ddb5322bfa))
* name check: remember misses for only one minute ([af163b5](https://github.com/Leaced/hub-app/commit/af163b522c10d65abd3a7a1669b88f2dd4648cdf))
* setup hint no longer appears on normal Hub pages ([667ff52](https://github.com/Leaced/hub-app/commit/667ff52c9537449285eb4df649a1e16aaf820378))
* tiles collapse on close, name check only after 1.2 s, profile pages ([63f00bb](https://github.com/Leaced/hub-app/commit/63f00bb9790eab385efaf0f8407bb7e30fbdfce4))
* token creation in the Hub: hint no longer covers the button ([27e742d](https://github.com/Leaced/hub-app/commit/27e742d14e52250b0fd6ef0c0fee5b4ec4c8a97a))
* app no longer hangs when opening external links (e.g. Lightning Talks) ([3e4e0a3](https://github.com/Leaced/hub-app/commit/3e4e0a3a88e2f071297feff81edc46f6ac7e6269))
* rooms no longer reload endlessly ([d00631d](https://github.com/Leaced/hub-app/commit/d00631da0402ed358acacb239bf920c8668dc5aa))
* recipient suggestions only from message contacts ([639e00c](https://github.com/Leaced/hub-app/commit/639e00c30b8573b982367181691067128c6a6a94))
* schedule crash without a token and invisible logo ([ef9f8cd](https://github.com/Leaced/hub-app/commit/ef9f8cd1b9bd747e3d2f7b87579147832afe1d8a))
* JVM target 17 for Android (WorkManager 2.12), ignore .svelte-check ([81c1099](https://github.com/Leaced/hub-app/commit/81c1099ad3943ed5fc1168ef884f779881a2b437))

### Performance Improvements

* load assemblies, projects and badges from the device, far fewer requests ([03bdf0a](https://github.com/Leaced/hub-app/commit/03bdf0aac91f4ea38da121e401085f4d6bf5dc01))
* faster schedule filter, smaller package, cache cleanup, sizes in rem ([c8c0f12](https://github.com/Leaced/hub-app/commit/c8c0f12a06085c785768d102ecd73c48da6f64c9))

### Documentation

* rewrite readmes, add guides for development and publishing ([30c9c3d](https://github.com/Leaced/hub-app/commit/30c9c3dd473f7d1bd809afb093c8e342303f53ff))
* describe wiki, network access, Rust package core and $state.raw ([70bcb91](https://github.com/Leaced/hub-app/commit/70bcb917b24c59823e5cdb55584e74b9f85df016))

### Styles

* calmer and more readable 40C3 theme ([3da0d44](https://github.com/Leaced/hub-app/commit/3da0d4469d2a8353a17f80e783a4c85e1cfc5441))

### Tests

* move Rust logic into its own package, run its tests in CI ([3c69f80](https://github.com/Leaced/hub-app/commit/3c69f807042e13c91743fd0257e3247abf4acc5c))

### Build System

* update dependencies according to the update overview ([be974bc](https://github.com/Leaced/hub-app/commit/be974bc5813fec5d219bbd7e2688a240eff14fb7))
* Android Gradle Plugin 9.5.0, workflow for an update overview ([62e8f5c](https://github.com/Leaced/hub-app/commit/62e8f5c85cbe050dc455e389a6c78b0f53867dad))
* latest versions ([731dfe7](https://github.com/Leaced/hub-app/commit/731dfe7936adfe7909ea2fd04334555541f40e47))
* add the Android project to the repo ([a10f9ba](https://github.com/Leaced/hub-app/commit/a10f9ba429269cabb0191d93aae9a44a8f22a84a))

### Continuous Integration

* publish through GitHub releases and a dedicated F-Droid repo ([ead025c](https://github.com/Leaced/hub-app/commit/ead025c8485e3562033d64bf3c55fbf5b968123d))
* Renovate no longer fails without RENOVATE_TOKEN ([1db83b0](https://github.com/Leaced/hub-app/commit/1db83b0af11c3ff625456ab4a584c591e93dd619))
* update overview shows problems and counts ([24b1e9e](https://github.com/Leaced/hub-app/commit/24b1e9e47017a74293f81bf3e408a6960d2235f6))
* JDK 26, as Gradle 9.9 does not support Java 27 yet ([735acf8](https://github.com/Leaced/hub-app/commit/735acf8244b8a14fb14fb52a7d9fe80e5ed5ab97))
* R8 only in release builds ([dc7716f](https://github.com/Leaced/hub-app/commit/dc7716f92b3f0fce381d19760fe0227370ea1e49))
* run Renovate daily, faster Android builds ([87daf3d](https://github.com/Leaced/hub-app/commit/87daf3d25c1bc7072310a927822866b2bdee8042))
* disable the Linux build for now, sketch F-Droid and Flatpak ([ae2b6c5](https://github.com/Leaced/hub-app/commit/ae2b6c53be0574d9c7b17d514ce28d5dc0db4b03))
* use the preinstalled Android SDK, update actions ([a176839](https://github.com/Leaced/hub-app/commit/a17683948d4629d077da3348cb045d27fa0d4971))
