/**
 * Nachrichten-Zustand: Zähler ungelesener Nachrichten (für Menü-Knopf und Kachel, wie im Hub)
 * und Meldung neuer Nachrichten, solange die App läuft. Braucht Token-Scope "messages".
 */
import { countUnread, listMessages } from "$lib/api/hub";
import { ApiError } from "$lib/api/client";
import { currentToken } from "$lib/core/settings.svelte";

export const inbox = $state<{ unread: number; available: boolean; lastIds: string[] }>({
  unread: 0,
  available: false,
  lastIds: [],
});

type NewMessagesListener = (msgs: { id: string; subject: string; from: string }[]) => void;
const listeners = new Set<NewMessagesListener>();
export function onNewMessages(fn: NewMessagesListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const SEEN_KEY = "hub-companion-seen-messages";

/** Aktualisiert den Zähler; meldet neue ungelesene Nachrichten (nicht beim ersten Mal). */
export async function refreshInbox(): Promise<void> {
  if (!currentToken()) {
    inbox.unread = 0;
    inbox.available = false;
    return;
  }
  try {
    inbox.unread = await countUnread();
    inbox.available = true;
    if (inbox.unread > 0) {
      const unread = (await listMessages("received")).filter((m) => m.read === false);
      let seen: string[] | null = null;
      try {
        seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "null");
      } catch {
        seen = null;
      }
      const fresh = seen ? unread.filter((m) => !seen!.includes(m.id)) : [];
      localStorage.setItem(SEEN_KEY, JSON.stringify(unread.map((m) => m.id).slice(0, 500)));
      if (fresh.length) {
        for (const fn of listeners) fn(fresh.map((m) => ({ id: m.id, subject: m.subject, from: m.sender?.username ?? "?" })));
      }
    }
  } catch (e) {
    // 401/403: Token ohne Scope "messages"
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) inbox.available = false;
  }
}
