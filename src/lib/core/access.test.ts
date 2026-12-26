import { describe, expect, it } from "vitest";
import { accessStatus, WARN_BEFORE_MS } from "./access.svelte";

describe("accessStatus", () => {
  const now = Date.parse("2026-12-26T12:00:00Z");
  const at = (validUntil: number, rejected = false) => accessStatus({ validUntil, rejected }, now);
  it("warnt rechtzeitig vor dem Ablauf", () => {
    expect(at(now + WARN_BEFORE_MS + 1)).toBe("ok");
    expect(at(now + WARN_BEFORE_MS)).toBe("expiring");
    expect(at(now)).toBe("expired");
  });
  it("unbekanntes Ablaufdatum ist kein Grund zur Warnung, eine Absage des Hubs schon", () => {
    expect(at(0)).toBe("ok");
    expect(at(0, true)).toBe("expired");
    expect(at(now + 10 * WARN_BEFORE_MS, true)).toBe("expired");
  });
});
