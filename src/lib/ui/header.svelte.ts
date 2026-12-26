/**
 * Inhalt der oberen Leiste (Nav.svelte). Jede Seite meldet ihren Titel über PageHeader an;
 * er steht dann nur dort und nicht noch einmal auf der Seite.
 */
import type { Snippet } from "svelte";

export interface PageAction {
  id: string;
  icon: string;
  label: string;
  /** zweite Zeile im Menü */
  hint?: string;
  /** Gibt es einen Text zurück, wird er kurz angezeigt („Kopiert“) */
  run: () => unknown;
}

export interface HeaderContent {
  title: string;
  /** Detailseite: Der (oft lange) Titel steht auf der Seite, die Leiste nennt nur den Bereich. */
  detail: boolean;
  /** eigene Bedienelemente, immer sichtbar (Stern, Umschalter) */
  actions?: Snippet;
  /** Aktionen nach Wichtigkeit; was nicht hineinpasst, liegt im Überlaufmenü (ActionMenu.svelte) */
  menu?: PageAction[];
}

class Header {
  #owner: object | null = null;
  current = $state.raw<HeaderContent | null>(null);

  set(owner: object, content: HeaderContent): void {
    this.#owner = owner;
    this.current = content;
  }
  /** Nur wer zuletzt gesetzt hat, darf leeren (Seitenwechsel: neue Seite kommt vor dem Abbau der alten). */
  clear(owner: object): void {
    if (this.#owner !== owner) return;
    this.#owner = null;
    this.current = null;
  }
}
export const header = new Header();
