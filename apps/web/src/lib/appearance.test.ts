import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { appearanceScript } from "./appearance";
import { BUILTIN_THEMES, THEME_LIBRARY_KEY, type AppearanceRuntime } from "./theme-definitions";
import { GET as barebonesDownload } from "../pages/themes/barebones.json.ts";
import { GET as schemaDownload } from "../pages/themes/schema.json.ts";

function page({ stored = {}, dark = false, blocked = false, failLibraryWrites = false }: {
  stored?: Record<string, string>; dark?: boolean; blocked?: boolean; failLibraryWrites?: boolean;
} = {}) {
  const data = new Map(Object.entries(stored));
  const painted = new Map<string, string>();
  const root = { dataset: {} as Record<string, string>, style: { colorScheme: "", setProperty(key: string, value: string) { painted.set(key, value); }, removeProperty(key: string) { painted.delete(key); } } };
  let meta = "light dark";
  const storage = {
    getItem(key: string) { if (blocked) throw new Error("Storage blocked"); return data.get(key) ?? null; },
    setItem(key: string, value: string) { if (blocked || (failLibraryWrites && key === THEME_LIBRARY_KEY)) throw new Error("Storage blocked"); data.set(key, value); },
    removeItem(key: string) { if (blocked) throw new Error("Storage blocked"); data.delete(key); },
  };
  const media = Object.assign(new EventTarget(), { matches: dark });
  const window = Object.assign(new EventTarget(), { matchMedia: () => media });
  const context = {
    document: { documentElement: root, querySelector: () => ({ setAttribute(_name: string, value: string) { meta = value; } }) },
    window, Event, TextEncoder, localStorage: storage,
  };
  if (blocked) Object.defineProperty(context, "localStorage", { get() { throw new Error("Storage blocked"); } });
  runInNewContext(appearanceScript, context);
  return {
    root, data, painted, runtime: (window as unknown as { hopyaAppearance: AppearanceRuntime }).hopyaAppearance, meta: () => meta,
    choose(name: string, detail: unknown) { window.dispatchEvent(new CustomEvent(name, { detail })); },
    system(matches: boolean) { media.matches = matches; media.dispatchEvent(new Event("change")); },
    storage(key: string | null, newValue: string | null) {
      if (key === null) data.clear(); else if (newValue === null) data.delete(key); else data.set(key, newValue);
      window.dispatchEvent(Object.assign(new Event("storage"), { key, newValue, storageArea: storage }));
    },
  };
}

// Existing browser coverage owns interaction/focus; these exercise the exact head
// script without React for mode preservation, safe fallback and cross-tab updates.
test("visual themes bootstrap before hydration and preserve the legacy color-mode preference", () => {
  const app = page({ stored: { "hopya-theme": "dark", "hopya-visual-theme": "next" } });
  assert.equal(app.root.dataset.visualTheme, "next");
  assert.equal(app.root.dataset.theme, "dark");
  assert.equal(app.meta(), "dark");
  app.choose("hopya-visual-theme-preference", "classic");
  assert.equal(app.root.dataset.visualTheme, "classic");
  assert.equal(app.root.style.colorScheme, "dark");
  assert.equal(app.data.get("hopya-theme"), "dark");
  assert.equal(app.data.get("hopya-visual-theme"), "classic");
  app.system(true);
  app.choose("hopya-theme-preference", null);
  assert.equal(app.root.dataset.theme, undefined);
  assert.equal(app.data.has("hopya-theme"), false);
  app.system(false);
  assert.equal(app.root.dataset.colorScheme, "light");
  assert.equal(app.root.dataset.visualTheme, "classic");
  const reopened = page({ stored: Object.fromEntries(app.data), dark: true });
  assert.equal(reopened.root.dataset.visualTheme, "classic");
  assert.equal(reopened.root.dataset.theme, undefined);
  assert.equal(reopened.root.style.colorScheme, "dark");
});

test("invalid preferences fall back independently and unsupported changes cannot reach the DOM or storage", () => {
  const app = page({ stored: { "hopya-theme": "bad", "hopya-visual-theme": "arbitrary-css" }, dark: true });
  assert.equal(app.root.dataset.visualTheme, "classic");
  assert.equal(app.root.dataset.theme, undefined);
  assert.equal(app.root.style.colorScheme, "dark");
  app.choose("hopya-visual-theme-preference", "next");
  app.choose("hopya-visual-theme-preference", { id: "classic" });
  app.choose("hopya-theme-preference", "bad");
  assert.equal(app.root.dataset.visualTheme, "next");
  assert.equal(app.data.get("hopya-visual-theme"), "next");
  assert.equal(app.root.dataset.theme, undefined);
  assert.equal(page({ stored: Object.fromEntries(app.data) }).root.dataset.visualTheme, "next");
});

test("blocked storage still allows page-local appearance changes and reports the persistence limit", () => {
  const app = page({ blocked: true, dark: true });
  assert.equal(app.root.dataset.visualTheme, "classic");
  app.choose("hopya-visual-theme-preference", "next");
  app.choose("hopya-theme-preference", "light");
  app.system(true);
  assert.equal(app.root.dataset.visualTheme, "next");
  assert.equal(app.root.style.colorScheme, "light");
  assert.equal(app.root.dataset.appearancePersistence, "unavailable");
});

test("other tabs synchronize mode and theme independently; clearing storage restores Classic and system mode", () => {
  const app = page({ stored: { "hopya-theme": "light" }, dark: true });
  app.storage("hopya-visual-theme", "next");
  assert.equal(app.root.dataset.visualTheme, "next");
  assert.equal(app.root.style.colorScheme, "light");
  app.storage("hopya-theme", "dark");
  assert.equal(app.root.dataset.visualTheme, "next");
  assert.equal(app.meta(), "dark");
  app.storage(null, null);
  assert.equal(app.root.dataset.visualTheme, "classic");
  assert.equal(app.root.dataset.theme, undefined);
  app.system(false);
  assert.equal(app.root.style.colorScheme, "light");
});

test("theme export/import/edit round-trips both palettes, restores before hydration and clears old token overrides", () => {
  const app = page();
  for (const theme of BUILTIN_THEMES) assert.equal(app.runtime.parseTheme(app.runtime.exportTheme(theme.id)).id, theme.id);
  const imported = app.runtime.importTheme(app.runtime.exportTheme("next"));
  assert.notEqual(imported.id, "next");
  const draft = app.runtime.draftTheme(imported.id);
  draft.theme.palettes.light.signal = "#7c3aed";
  draft.theme.palettes.dark.signal = "#7c3aed";
  draft.theme.metrics = { controlRadius: 3, panelRadius: 4, elevation: "none" };
  app.runtime.saveTheme(draft.theme, draft.baseline);
  app.choose("hopya-visual-theme-preference", imported.id);
  assert.equal(app.root.dataset.activeTheme, imported.id);
  assert.equal(app.root.dataset.visualTheme, "next");
  assert.equal(app.painted.get("--signal"), "#7c3aed");
  assert.equal(app.painted.get("--theme-control-radius"), "3px");
  const restored = page({ stored: Object.fromEntries(app.data), dark: true });
  assert.equal(restored.root.dataset.activeTheme, imported.id);
  assert.equal(restored.painted.get("--signal"), "#7c3aed");
  assert.equal(restored.painted.get("--ink"), draft.theme.palettes.dark.ink);
  const reimported = restored.runtime.importTheme(restored.runtime.exportTheme(imported.id));
  assert.notEqual(reimported.id, imported.id);
  assert.equal(restored.runtime.snapshot().themes.length, 5);
  restored.runtime.removeTheme(imported.id);
  assert.equal(restored.root.dataset.activeTheme, "classic");
  assert.equal(restored.painted.get("--ink"), BUILTIN_THEMES[0]!.palettes.dark.ink);
  assert.equal(restored.painted.has("--theme-control-radius"), false);
  assert.equal(restored.root.dataset.themeControlRadius, undefined);
});

test("untrusted theme files cannot inject CSS/unknown fields, hide core text or bypass format and size bounds", () => {
  const app = page();
  const template = JSON.parse(app.runtime.exportTheme("barebones"));
  const original = JSON.stringify(app.runtime.snapshot());
  for (const invalid of [
    { ...template, version: 2 },
    { ...template, css: "body { display: none }" },
    { ...template, palettes: { ...template.palettes, light: { ink: "url(https://example.test)" } } },
    { ...template, palettes: { ...template.palettes, light: JSON.parse('{"__proto__":"#ffffff"}') } },
    { ...template, palettes: { ...template.palettes, light: { ink: "#ffffff", surface: "#ffffff" } } },
    { ...template, palettes: { ...template.palettes, light: { focus: "#ffffff" } } },
    { ...template, metrics: { panelRadius: 999 } },
  ]) assert.throws(() => app.runtime.importTheme(JSON.stringify(invalid)));
  assert.throws(() => app.runtime.importTheme(" ".repeat(65537)));
  assert.equal(JSON.stringify(app.runtime.snapshot()), original);
  assert.equal(app.data.has(THEME_LIBRARY_KEY), false);
});

test("theme library limits, built-in immutability and stale edits protect previously saved themes", () => {
  const app = page();
  const content = app.runtime.exportTheme("barebones");
  const imported = app.runtime.importTheme(content);
  const stale = app.runtime.draftTheme(imported.id);
  const changed = app.runtime.draftTheme(imported.id);
  changed.theme.name = "Changed elsewhere";
  app.runtime.saveTheme(changed.theme, changed.baseline);
  assert.throws(() => app.runtime.saveTheme(stale.theme, stale.baseline), /another tab/);
  assert.equal(app.runtime.draftTheme(imported.id).theme.name, "Changed elsewhere");
  assert.throws(() => app.runtime.saveTheme(BUILTIN_THEMES[0]!, null), /read-only/);
  assert.throws(() => app.runtime.removeTheme("next"), /cannot be removed/);
  for (let count = 1; count < 12; count++) app.runtime.importTheme(content);
  const saved = app.data.get(THEME_LIBRARY_KEY);
  assert.throws(() => app.runtime.importTheme(content), /12 custom themes/);
  assert.equal(app.data.get(THEME_LIBRARY_KEY), saved);
});

test("failed persistence and corrupt saved libraries never silently overwrite or discard theme data", () => {
  const app = page({ failLibraryWrites: true });
  assert.throws(() => app.runtime.importTheme(app.runtime.exportTheme("barebones")), /draft is retained/);
  assert.equal(app.runtime.snapshot().themes.length, 3);
  assert.equal(app.runtime.snapshot().persistent, false);
  const unfinished = app.runtime.draftTheme("barebones");
  unfinished.theme.palettes.light.ink = "unfinished";
  const backup = app.runtime.exportDraft(unfinished.theme);
  assert.equal(JSON.parse(backup).palettes.light.ink, "unfinished");
  assert.throws(() => app.runtime.parseTheme(backup));
  assert.equal(app.runtime.snapshot().themes.length, 3);
  const corrupt = page({ stored: { [THEME_LIBRARY_KEY]: "invalid", "hopya-visual-theme": "lost-custom" } });
  assert.equal(corrupt.root.dataset.activeTheme, "classic");
  assert.ok(corrupt.runtime.snapshot().libraryError);
  assert.throws(() => corrupt.runtime.importTheme(corrupt.runtime.exportTheme("next")), /cannot be changed safely/);
  assert.equal(corrupt.data.get(THEME_LIBRARY_KEY), "invalid");
  corrupt.runtime.resetLibrary();
  assert.equal(corrupt.data.has(THEME_LIBRARY_KEY), false);
});

test("catalogue changes synchronize custom palettes across tabs without clearing the color-mode choice", () => {
  const app = page({ stored: { "hopya-theme": "dark" } });
  const custom = app.runtime.importTheme(app.runtime.exportTheme("barebones"));
  app.choose("hopya-visual-theme-preference", custom.id);
  custom.palettes.dark.ink = "#eeeeee";
  app.storage(THEME_LIBRARY_KEY, JSON.stringify([custom]));
  assert.equal(app.painted.get("--ink"), "#eeeeee");
  assert.equal(app.root.dataset.theme, "dark");
  app.storage(THEME_LIBRARY_KEY, null);
  assert.equal(app.root.dataset.activeTheme, "classic");
  assert.equal(app.root.dataset.theme, "dark");
  assert.equal(app.painted.get("--ink"), BUILTIN_THEMES[0]!.palettes.dark.ink);
});

test("downloadable Barebones is the actual importable built-in template, without account data", async () => {
  const response = await barebonesDownload({} as never);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Content-Disposition")!, /attachment/);
  const theme = page().runtime.parseTheme(await response.text());
  assert.equal(theme.id, "barebones");
  assert.equal(theme.metrics.elevation, "none");
  assert.deepEqual(JSON.parse(JSON.stringify(theme)), BUILTIN_THEMES.find(theme => theme.id === "barebones"));
  const schema = await (await schemaDownload({} as never)).json();
  assert.equal(schema.properties.version.const, 1);
  assert.equal(schema.properties.palettes.properties.light.additionalProperties, false);
  for (const key of Object.keys(theme.palettes.light)) assert.ok(schema.properties.palettes.properties.light.properties[key]);
});
