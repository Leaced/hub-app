//! Regeln für die Webansicht: Sie zeigt nur die App selbst, nie fremde Seiten.
//!
//! Links öffnet die Oberfläche über openExternal() (src/lib/hub/web.ts). Diese Regeln fangen ab,
//! was daran vorbeigeht: Webseiten gehen in den Browser-Tab des Systems, alles andere wird blockiert.

use url::Url;

#[derive(Debug, PartialEq, Eq)]
pub enum Decision {
    /// Seite der App.
    Allow,
    /// Im Browser-Tab des Systems (bzw. in der zuständigen App) öffnen.
    External,
    /// Einfach blockieren (z. B. file:, javascript:).
    Block,
}

pub fn decide(url: &Url, app_origin: &Url) -> Decision {
    if url.scheme() == app_origin.scheme()
        && url.host_str() == app_origin.host_str()
        && url.port_or_known_default() == app_origin.port_or_known_default()
    {
        return Decision::Allow;
    }
    match url.scheme() {
        "about" => Decision::Allow,
        "https" | "http" | "mailto" | "tel" | "geo" => Decision::External,
        _ => Decision::Block,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn u(s: &str) -> Url {
        Url::parse(s).unwrap()
    }

    #[test]
    fn app_origin_allowed() {
        let app = u("tauri://localhost");
        assert_eq!(decide(&u("tauri://localhost/index.html#/badges"), &app), Decision::Allow);
        let app = u("http://tauri.localhost");
        assert_eq!(decide(&u("http://tauri.localhost/"), &app), Decision::Allow);
        assert_eq!(decide(&u("http://tauri.localhost.evil.org/"), &app), Decision::External);
        assert_eq!(decide(&u("http://tauri.localhost:8080/"), &app), Decision::External);
    }

    #[test]
    fn everything_else_leaves_the_app() {
        let app = u("http://tauri.localhost");
        assert_eq!(decide(&u("https://events.ccc.de/congress/2026/hub/de/"), &app), Decision::External);
        assert_eq!(decide(&u("https://example.org/"), &app), Decision::External);
        assert_eq!(decide(&u("mailto:a@example.org"), &app), Decision::External);
        assert_eq!(decide(&u("file:///etc/passwd"), &app), Decision::Block);
        assert_eq!(decide(&u("javascript:alert(1)"), &app), Decision::Block);
        assert_eq!(decide(&u("data:text/html,x"), &app), Decision::Block);
    }
}
