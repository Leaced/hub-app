# Hub Companion

The [Hub](https://events.ccc.de/congress/2026/hub) of the Chaos Communication Congress as an Android app:
structured like the Hub, adapted for phones, usable offline.

**Unofficial, not made by the CCC.** Free software (EUPL 1.2), without ads, tracking or Google services.
[Deutsch](README.de.md)

<p>
  <img src="fdroid/metadata/de.leaced.hubcompanion/en-US/images/phoneScreenshots/1.png" alt="Schedule as a list" width="200" />
  <img src="fdroid/metadata/de.leaced.hubcompanion/en-US/images/phoneScreenshots/2.png" alt="Schedule as a calendar" width="200" />
  <img src="fdroid/metadata/de.leaced.hubcompanion/en-US/images/phoneScreenshots/3.png" alt="Page of a talk with live translation" width="200" />
  <img src="fdroid/metadata/de.leaced.hubcompanion/en-US/images/phoneScreenshots/4.png" alt="Badges" width="200" />
</p>

*The screenshots show made-up talks and names.*

## Install

F-Droid is the easiest way, as updates arrive by themselves. On your phone,
**[open this page](https://leaced.github.io/hub-app/)** and tap the button that opens the repo in F-Droid.
Or add the address in F-Droid under *Settings → Repositories*:

```
https://leaced.github.io/hub-app/fdroid/repo?fingerprint=9A6100C51613BA53ECE25308B0018B2A82C9681EA17F29C167CA62181FC3E01D
```

Without F-Droid: download the APK from the [releases](https://github.com/Leaced/hub-app/releases). You need Android 7
or later and a 64-bit ARM device (almost all since 2017).

**Used a test build before?** It was signed with a different key. Uninstall it once and log in again.
Your favourites are stored in the Hub and are kept.

## Features

- **Schedule** as a list and a calendar: all talks, self-organized sessions and events without a room, with search and
  filters (day, room, kind, track, language, recording)
- **Live translations** and sign language are shown for each talk and can be filtered
- **Favourites** from your Hub account, can be changed offline. Import from EventFahrplan via "Share" or as a file
- **Notifications**: reminders for favourites, schedule changes, new messages, even when the app is closed
- **Assemblies**, **projects** and **rooms** with links, upcoming events and c3nav
- **Profiles** of participants with roles, links and all their events
- **Badges**: your collection, all badges by category, redeem by QR code, link or camera app
- **Messages**: read, write and reply
- **Wiki** and **exchanges**, read-only
- **Live streams and recordings**: linked directly from the talk
- **Themes**: 40C3 dark and light, Hub dark, light and high contrast, 39C3. English and German

Not available yet, as the Hub has no API for it: editing your own profile, accepting badges, writing in the wiki or the
exchanges. The app opens the matching page in the browser instead.

## Log in

The app needs a Hub account. On first launch it takes you to the "API Tokens" page of the Hub. Create a token there, copy it
and paste it into the app. Required scopes are `profile`, `read_private`, `read_favorites` (preselected) and `interact`,
`messages` and `write_favorites`. If one is missing, the app tells you. Logging out revokes the token.

## Privacy and security

- The token is stored encrypted on the device (AES-256-GCM, key in the Android Keystore). App data is excluded from backups.
- The app only fetches data from `https://*.ccc.de`, `https://*.c3nav.de` and this repo (list of events).
  Images on wiki pages may come from other addresses, stream previews from `https://*.c3voc.de`.
- The app asks before opening external links, like the Hub. Pages open in the browser, not in the app.
- Content from the Hub (wiki, exchanges) is sanitized, without scripts and forms.
- Error reports stay on the device until you send them yourself.

## Accessibility

Font size up to 200 % (on top of the system setting), labelled controls and focus management for screen readers and keyboards,
a high-contrast theme, respects "reduce motion". Something does not work?
[Please report it](https://github.com/Leaced/hub-app/issues).

## Contributing

Bugs and ideas: [issues](https://github.com/Leaced/hub-app/issues), in English or German. The app lists crashes under
"Error reports" and can open an issue from there. Changes per version: [changelog](CHANGELOG.md).

Guides (in German):

- [Development](docs/entwickeln.md): structure, new pages, themes and events
- [Publishing](docs/veroeffentlichen.md): new versions, F-Droid repo, keys
- [Configuration](config/README.md): events and menu entries without an app update

## License and sources

Copyright © 2026 Leaced and contributors. Licensed under the [EUPL 1.2](LICENSE) (MIT up to version 0.2.2). It is available
[in 23 official EU languages](https://interoperable-europe.ec.europa.eu/collection/eupl/eupl-text-eupl-12), all equally valid.

The files in [`src/themes/hub/`](src/themes/hub/README.md) come from the
[Hub source code](https://git.cccv.de/hub/hub), also EUPL 1.2. Third-party content is subject to its own licenses:
40C3 theme: mcgraw (CC0). 39C3 theme: Nina Bender and Bernd Volmer. Fonts: Jersey 10 and Oxanium (OFL), Hack (MIT/Bitstream Vera).
QR detection: jsQR (Apache-2.0). Icons: [Bootstrap Icons](https://icons.getbootstrap.com) (MIT).
