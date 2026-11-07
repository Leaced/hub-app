//! Regeln für die eingebaute Webansicht.
//!
//! - App-Seiten (eigener Ursprung) sind immer erlaubt.
//! - Hub-/CCC-Seiten (https, *.ccc.de, *.cccv.de) öffnen sich in der App-Webansicht.
//!   Dort gibt es keinen Zugriff auf Tauri-Befehle (Capabilities gelten nur lokal).
//! - Alles andere öffnet der System-Browser.

use tauri::Url;

/// Domains, die in der App-Webansicht geöffnet werden dürfen (inkl. Subdomains).
pub const ALLOWED_DOMAINS: &[&str] = &["ccc.de", "cccv.de"];

pub fn host_allowed(host: &str) -> bool {
    ALLOWED_DOMAINS
        .iter()
        .any(|d| host == *d || host.ends_with(&format!(".{d}")))
}

#[derive(Debug, PartialEq, Eq)]
pub enum Decision {
    /// In der App-Webansicht laden.
    Allow,
    /// Im System-Browser öffnen, in der App blockieren.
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
        "about" | "blob" | "data" => Decision::Allow,
        "https" => match url.host_str() {
            Some(h) if host_allowed(h) => Decision::Allow,
            Some(_) => Decision::External,
            None => Decision::Block,
        },
        "http" | "mailto" | "tel" | "geo" => Decision::External,
        _ => Decision::Block,
    }
}

/// Wird in jede Seite eingefügt (Quelltext: hub_page.js). Auf Hub-Seiten erscheint ein
/// Knopf „App“ zurück zur App, die System-Schriftgröße (Android) wird übernommen und bei
/// der Einrichtung wird der neu angelegte Token an die App übergeben.
pub fn init_script(app_origin: &str) -> String {
    const SCRIPT: &str = include_str!("hub_page.js");
    SCRIPT.replace(
        "__APP__",
        &serde_json::to_string(app_origin.trim_end_matches('/')).unwrap(),
    )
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
    }

    #[test]
    fn init_script_has_origin() {
        let s = init_script("http://tauri.localhost/");
        assert!(s.contains(r#"var APP = "http://tauri.localhost";"#));
        assert!(!s.contains("__APP__"));
    }

    #[test]
    fn hub_allowed_others_external() {
        let app = u("tauri://localhost");
        assert_eq!(decide(&u("https://events.ccc.de/congress/2026/hub/de/board/"), &app), Decision::Allow);
        assert_eq!(decide(&u("https://ccc.de/"), &app), Decision::Allow);
        assert_eq!(decide(&u("https://example.org/"), &app), Decision::External);
        assert_eq!(decide(&u("https://evilccc.de/"), &app), Decision::External);
        assert_eq!(decide(&u("https://ccc.de.evil.org/"), &app), Decision::External);
        assert_eq!(decide(&u("http://events.ccc.de/"), &app), Decision::External);
        assert_eq!(decide(&u("file:///etc/passwd"), &app), Decision::Block);
        assert_eq!(decide(&u("javascript:alert(1)"), &app), Decision::Block);
    }
}
