/**
 * Nachrichten-Zustand: Zähler ungelesener Nachrichten (für Menü-Knopf und Kachel, wie im Hub)
 * und Meldung neuer Nachrichten, solange die App läuft. Braucht Token-Scope "messages".
 */
import { countUnread, listMessages } from "$lib/api/hub";
import { ApiError } from "$lib/api/client";
import { currentToken } from "$lib/core/settings.svelte";
import { readMessagesWatch, writeMessagesWatch } from "$lib/notify/watch";

export const inbox = $state<{ unread: number; available: boolean; unreadIds: string[] }>({
  unread: 0,
  available: false,
  unreadIds: [],
});

type NewMessagesListener = (msgs: { id: string; subject: string; from: string }[]) => void;
const listeners = new Set<NewMessagesListener>();
export function onNewMessages(fn: NewMessagesListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Aktualisiert den Zähler und meldet neue ungelesene Nachrichten. Die Liste bereits gesehener
 * IDs teilt sich die App mit der Android-Hintergrundprüfung (watch.ts) – so wird jede
 * Nachricht nur einmal gemeldet. Beim allerersten Abruf wird nichts gemeldet.
 */
export async function refreshInbox(): Promise<void> {
  if (!currentToken()) {
    inbox.unread = 0;
    inbox.unreadIds = [];
    inbox.available = false;
    return;
  }
  try {
    inbox.unread = await countUnread();
    inbox.available = true;
    const state = await readMessagesWatch();
    if (!state) return;
    const unread = inbox.unread > 0 ? (await listMessages("received")).filter((m) => m.read === false) : [];
    inbox.unreadIds = unread.map((m) => m.id);
    const fresh = state.initialized ? unread.filter((m) => !state.seen.includes(m.id)) : [];
    const seen = [...new Set([...unread.map((m) => m.id), ...state.seen])].slice(0, 500);
    await writeMessagesWatch({ ...state, seen, initialized: true });
    if (fresh.length) {
      for (const fn of listeners) fn(fresh.map((m) => ({ id: m.id, subject: m.subject, from: m.sender?.username ?? "?" })));
    }
  } catch (e) {
    // 401/403: Token ohne Scope "messages"
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) inbox.available = false;
  }
}
