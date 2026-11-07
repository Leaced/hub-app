/// <reference types="svelte" />
/// <reference types="vite/client" />

/** App-Version aus package.json (vite.config.ts) */
declare const __APP_VERSION__: string;

/** Leichte hls.js-Ausgabe (gleiche API, ohne DRM/Untertitel) */
declare module "hls.js/light" {
  export { default } from "hls.js";
  export * from "hls.js";
}
