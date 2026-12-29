/** „Rückgängig“ für versehentlich entfernte Favoriten. Angezeigt von UndoBar.svelte. */
export interface Undo {
  /** Worum es geht; ändert man es selbst wieder, verschwindet das Angebot (dropUndo) */
  key: string;
  title: string;
  run: () => unknown;
}

export const undo = $state<{ current: Undo | null }>({ current: null });

/** Es gibt immer nur ein Angebot, das neueste */
export function offerUndo(key: string, title: string, run: () => unknown): void {
  undo.current = { key, title, run };
}

/** Ohne key: in jedem Fall verwerfen (andere Veranstaltung, abgemeldet) */
export function dropUndo(key?: string): void {
  if (!key || undo.current?.key === key) undo.current = null;
}
