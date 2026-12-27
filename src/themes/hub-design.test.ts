import { hubDesigns } from "virtual:hub-designs";
import { describe, expect, it } from "vitest";
import { contrast, convertHubDesign, designLabel, parseColor } from "./hub-design";

/** Auszug aus einer fertigen CSS-Datei des Hubs */
const css = (dark: string, extra = "") => `
@font-face{font-family:"Eigene";src:url("../x/fonts/a.woff2") format("woff2")}
:root,[data-bs-theme=light]{--bs-primary:#0d6efd;--bs-secondary:#222;--bs-success:#198754;--bs-warning:#ffc107;--bs-danger:#dc3545;--bs-font-sans-serif:"Eigene";--bs-border-radius:0.5rem;--bs-body-bg:#fff;--bs-body-color:#212529}
[data-bs-theme=dark]{--bs-body-bg:${dark};--bs-body-color:#ebedf0;--bs-secondary-bg:#232623;--bs-secondary-color:rgba(255,255,255,.65)}
.hub-head-page{color:#ebedf0;font:700 2.5rem "Titel"}.hub-section-title{color:#75b44b}
.hub-main-navbar{background-color:#131d0c}.hub-main-navbar__item{color:var(--bs-secondary-color) !important}
@media(min-width: 768px){.hub-main-navbar{background-color:red}}${extra}`;

const on = (tokens: Record<string, string>, fg: string, bg: string) => contrast(parseColor(tokens[fg])!, parseColor(tokens[bg])!);

describe("convertHubDesign", () => {
  it("liest Farben, Schriften und Rundung eines dunklen Designs", () => {
    const { scheme, tokens, fonts } = convertHubDesign(css("#001300"));
    expect(scheme).toBe("dark");
    expect(tokens).toMatchObject({
      "--c-bg": "#001300",
      "--c-surface": "#232623",
      "--c-text": "#ebedf0",
      "--c-heading-2": "#75b44b",
      "--c-menu": "#131d0c",
      "--c-menu-item": "rgba(255, 255, 255, 0.65)",
      "--radius": "0.5rem",
      "--fw-heading": "700",
    });
    expect(tokens["--font-body"]).toMatch(/^"Eigene", system-ui/);
    expect(tokens["--font-heading"]).toMatch(/^"Titel", "Eigene"/);
    expect(fonts).toHaveLength(1);
  });
  it("nimmt bei hellem Grund die hellen Werte", () => {
    const { scheme, tokens } = convertHubDesign(css("#fff"));
    expect(scheme).toBe("light");
    expect(tokens["--c-text"]).toBe("#212529");
  });
  it("macht unlesbare Akzente lesbar", () => {
    const { tokens } = convertHubDesign(css("#001300"));
    expect(tokens["--c-secondary"]).not.toBe("#222222");
    expect(on(tokens, "--c-secondary", "--c-bg")).toBeGreaterThanOrEqual(4.5);
    expect(on(tokens, "--c-on-secondary", "--c-secondary")).toBeGreaterThanOrEqual(4.5);
  });
  it("lehnt anderes CSS ab", () => {
    expect(() => convertHubDesign("body{color:red}")).toThrow(/kein Design/);
  });
});

it("liest auch hsl() und rgb() mit Leerzeichen", () => {
  expect(parseColor("hsl(96, 41.176%, 8%)")?.map(Math.round)).toEqual([19, 29, 12, 1]);
  expect(parseColor("rgb(1 2 3 / 50%)")).toEqual([1, 2, 3, 0.5]);
  expect(parseColor("none")).toBeNull();
});

it("alle Dateien in hub/themes werden zu Designs", () => {
  expect(hubDesigns.map((d) => d.id)).toEqual(expect.arrayContaining(["39c3", "40c3", "40c3-proportional", "hub-dark", "hub-high-contrast", "hub-light"]));
  expect(hubDesigns.find((d) => d.id === "hub-light")?.scheme).toBe("light");
});

it("macht aus der ID einen Namen", () => {
  expect(designLabel("41c3")).toBe("41C3");
  expect(designLabel("easterhegg-2027")).toBe("Easterhegg 2027");
});
