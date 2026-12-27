/// <reference types="svelte" />
/// <reference types="vite/client" />

/** App-Version aus package.json (vite.config.ts) */
declare const __APP_VERSION__: string;

/** Aus src/themes/hub/themes/ erzeugt (vite.hub-designs.ts) */
declare module "virtual:hub-designs" {
  export const hubDesigns: { id: string; label: string; scheme: "dark" | "light" }[];
}
