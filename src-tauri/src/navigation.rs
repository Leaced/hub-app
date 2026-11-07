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

/// Wird in jede Seite eingefügt. Auf Hub-Seiten erscheint ein Knopf "Zurück zur App"
/// und die System-Schriftgröße (Android) wird übernommen.
pub fn init_script(app_origin: &str) -> String {
    format!(
        r#"(function () {{
  var APP = {origin};
  // location.origin ist bei eigenen Schemes (tauri://) teils "null", daher selbst zusammensetzen.
  if (location.protocol + "//" + location.host === APP || window.top !== window) return;
  // Android: System-Schriftgröße auch auf Hub-Seiten anwenden (Bridge aus MainActivity.kt).
  try {{
    var fs = window.HubCompanionSystem && window.HubCompanionSystem.fontScale();
    if (fs && Math.abs(fs - 1) > 0.01) document.documentElement.style.fontSize = Math.round(fs * 100) + "%";
  }} catch (e) {{}}
  function add() {{
    if (document.getElementById("hub-companion-back")) return;
    var a = document.createElement("a");
    a.id = "hub-companion-back";
    a.href = APP + "/";
    a.textContent = "← App";
    a.setAttribute("aria-label", "Zurück zur App");
    a.style.cssText = "position:fixed;z-index:2147483647;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));" +
      "padding:10px 16px;border-radius:999px;background:#111;color:#fff;font:600 15px system-ui,sans-serif;" +
      "text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.5);border:1px solid #444";
    document.body.appendChild(a);
  }}
  if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
}})();"#,
        origin = serde_json::to_string(app_origin.trim_end_matches('/')).unwrap()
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
