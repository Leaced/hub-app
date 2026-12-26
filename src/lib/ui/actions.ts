import type { EventConfig } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { share } from "$lib/core/share";
import { settings } from "$lib/core/settings.svelte";
import { reportLink, shareLink } from "$lib/hub/links";
import { openExternal } from "$lib/hub/web";
import type { PageAction } from "./header.svelte";

/** „Teilen“, „Im Hub öffnen“ und „Melden“ für eine Seite des Hubs. about: Zeile unter dem Titel, z. B. Zeit und Ort */
export function hubActions(ev: Pick<EventConfig, "hubBase">, url: string, title: string, about = ""): PageAction[] {
  const list: PageAction[] = [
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
  // Nur was zum Hub gehört, kann dessen Moderation bearbeiten
  if (url.startsWith(`${ev.hubBase}/`)) {
    const slug = decodeURIComponent(url.split("/").filter(Boolean).pop() ?? "");
    list.push({ id: "report", icon: "exclamation-diamond", label: t({ de: "Melden", en: "Report" }), run: () => openExternal(reportLink(ev, settings.lang, url, slug)) });
  }
  return list;
}
