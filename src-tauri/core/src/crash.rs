//! Format der Absturzberichte aus Rust (geschrieben vom Panic-Hook in der App, gelesen von
//! der Oberfläche: src/lib/crash/reports.svelte.ts → parseNativeReport).

/// Obergrenze, damit eine kaputte Datei die Oberfläche nicht flutet.
pub const MAX_LEN: usize = 32 * 1024;

/// Kürzt auf höchstens `max` Bytes, ohne ein Zeichen zu zerteilen.
/// (`String::truncate` bricht mitten in einem Umlaut mit einer Panic ab – im Panic-Hook fatal.)
pub fn truncate(s: &mut String, max: usize) {
    if s.len() <= max {
        return;
    }
    let mut end = max;
    while !s.is_char_boundary(end) {
        end -= 1;
    }
    s.truncate(end);
}

/// Text des Berichts (ohne Zeitstempel-Bibliothek: Sekunden seit 1970).
pub fn format_report(info: &str, thread: Option<&str>, unix_secs: u64) -> String {
    let mut s = format!("time={unix_secs}\nthread={}\n{info}", thread.unwrap_or("?"));
    truncate(&mut s, MAX_LEN);
    s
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

    #[test]
    fn truncate_keeps_whole_characters() {
        // "ä" belegt zwei Bytes; die Grenze fällt mitten hinein
        let mut s = "ä".repeat(MAX_LEN);
        s.insert(0, 'x');
        let r = format_report(&s, None, 0);
        assert!(r.len() <= MAX_LEN);
        assert!(r.ends_with('ä'));
    }
}
