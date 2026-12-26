import type { EventConfig } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { share } from "$lib/core/share";
import { shareLink } from "$lib/hub/links";
import { openExternal } from "$lib/hub/web";
import type { PageAction } from "./header.svelte";

/** „Teilen“ und „Im Hub öffnen“ für eine Seite des Hubs. about: Zeile unter dem Titel, z. B. Zeit und Ort */
export function hubActions(ev: Pick<EventConfig, "hubBase">, url: string, title: string, about = ""): PageAction[] {
  return [
    {
      id: "share",
      icon: "share",
      label: t({ de: "Teilen", en: "Share" }),
      run: async () => {
        const how = await share(title, [title, about, shareLink(ev, url)].filter(Boolean).join("\n"));
        return how === "copied" ? t({ de: "In die Zwischenablage kopiert", en: "Copied to clipboard" }) : undefined;
      },
    },
    { id: "hub", icon: "globe", label: t({ de: "Im Hub öffnen", en: "Open in Hub" }), run: () => openExternal(url) },
  ];
}
