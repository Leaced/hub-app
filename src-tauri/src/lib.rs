mod crash;

use hub_companion_core::navigation::{decide, init_script, Decision};
use tauri::{Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

/// Ursprung, unter dem die App-Oberfläche geladen wird.
fn app_origin(app: &tauri::App) -> Url {
    #[cfg(debug_assertions)]
    if let Some(dev) = app.config().build.dev_url.clone() {
        return dev;
    }
    let _ = app;
    if cfg!(any(target_os = "android", target_os = "windows")) {
        Url::parse("http://tauri.localhost").unwrap()
    } else {
        Url::parse("tauri://localhost").unwrap()
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_notification::init());

    builder
        .invoke_handler(tauri::generate_handler![crash::take_crash])
        .setup(|app| {
            crash::install(app.handle());
            let origin = app_origin(app);
            let handle = app.handle().clone();
            let nav_origin = origin.clone();

            let win = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .initialization_script(&init_script(origin.as_str()))
                .on_navigation(move |url| match decide(url, &nav_origin) {
                    Decision::Allow => true,
                    Decision::External => {
                        // Nicht im Navigations-Callback selbst öffnen: Unter Android läuft er auf
                        // dem UI-Thread, das Opener-Plugin wartet ebenfalls auf ihn → App hängt.
                        let handle = handle.clone();
                        let target = url.to_string();
                        tauri::async_runtime::spawn(async move {
                            // Browser-Tab über der App (Android); mailto:, tel: … an die zuständige App
                            let tab = target.starts_with("http").then_some("inAppBrowser");
                            let _ = handle.opener().open_url(target, tab);
                        });
                        false
                    }
                    Decision::Block => false,
                });

            #[cfg(desktop)]
            let win = win.title("Hub Companion").inner_size(420.0, 820.0).min_inner_size(360.0, 480.0);

            win.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Fehler beim Starten der App");
}
