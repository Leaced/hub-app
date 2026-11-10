//! Logik des Hub Companion, die ohne Tauri auskommt: Navigationsregeln der Webansicht,
//! das Skript für Hub-Seiten und das Format der Absturzberichte.
//!
//! Als eigenes Paket, damit `cargo test -p hub-companion-core` ohne Android-SDK oder
//! webkit2gtk läuft – lokal und in der CI (.github/workflows/build.yml, Job „check“).

pub mod crash;
pub mod navigation;
