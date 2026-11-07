//! Absturzberichte aus Rust: Ein Panic-Hook schreibt Meldung und Ort in eine Datei im
//! App-Datenordner. Beim nächsten Start holt die Oberfläche sie mit `take_crash` ab und
//! zeigt sie an (Einstellungen → Fehlerberichte). Es wird nichts automatisch verschickt.

use std::path::PathBuf;
use tauri::{AppHandle, Manager, Runtime};

const FILE: &str = "crash-rust.txt";
/// Obergrenze, damit eine kaputte Datei die Oberfläche nicht flutet.
const MAX_LEN: usize = 32 * 1024;

fn crash_file<R: Runtime>(app: &AppHandle<R>) -> Option<PathBuf> {
    app.path().app_data_dir().ok().map(|d| d.join(FILE))
}

/// Text des Berichts (ohne Zeitstempel-Bibliothek: Sekunden seit 1970).
pub fn format_report(info: &str, thread: Option<&str>, unix_secs: u64) -> String {
    let mut s = format!("time={unix_secs}\nthread={}\n{info}", thread.unwrap_or("?"));
    s.truncate(MAX_LEN);
    s
}

pub fn install<R: Runtime>(app: &AppHandle<R>) {
    let Some(path) = crash_file(app) else { return };
    let previous = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        let secs = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        let report = format_report(&info.to_string(), std::thread::current().name(), secs);
        if let Some(dir) = path.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(&path, report);
        previous(info);
    }));
}

/// Gespeicherten Bericht abholen und löschen.
#[tauri::command]
pub fn take_crash<R: Runtime>(app: AppHandle<R>) -> Option<String> {
    let path = crash_file(&app)?;
    let mut text = std::fs::read_to_string(&path).ok()?;
    let _ = std::fs::remove_file(&path);
    text.truncate(MAX_LEN);
    Some(text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn report_contains_parts() {
        let r = format_report("panicked at src/lib.rs:1:1:\nboom", Some("main"), 42);
        assert!(r.starts_with("time=42\nthread=main\n"));
        assert!(r.contains("boom"));
    }

    #[test]
    fn report_is_bounded() {
        let long = "x".repeat(MAX_LEN * 2);
        assert_eq!(format_report(&long, None, 0).len(), MAX_LEN);
    }
}
