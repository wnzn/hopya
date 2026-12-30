import { BUILTIN_THEMES, THEME_LIMITS, THEME_LIBRARY_KEY, THEME_TOKEN_GROUPS, THEME_ALPHA_TOKENS } from "./theme-definitions";

// A single registry feeds the editor, exports and early runtime. Escape HTML
// boundaries even though these built-in definitions are developer-owned.
const config = JSON.stringify({ builtins: BUILTIN_THEMES, limits: THEME_LIMITS, libraryKey: THEME_LIBRARY_KEY, alphaTokens: THEME_ALPHA_TOKENS, tokens: THEME_TOKEN_GROUPS.flatMap(group => [...group.tokens]) })
  .replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

/** Literal head script: one validator/runtime, no eval or bundler helper closures. */
export const appearanceScript = `(() => { const config = ${config};\n` + String.raw`
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const modeKey = "hopya-theme", visualKey = "hopya-visual-theme";
  const builtin = id => config.builtins.find(theme => theme.id === id);
  const clone = value => JSON.parse(JSON.stringify(value));
  const bytes = text => new TextEncoder().encode(text).byteLength;
  const validMode = value => value === "light" || value === "dark";
  const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const exactKeys = (value, keys) => object(value) && Object.keys(value).every(key => keys.includes(key));
  const required = (value, keys) => keys.every(key => Object.hasOwn(value, key));
  const text = (value, max, nonempty = false) => typeof value === "string" && value.length <= max && (!nonempty || value.trim().length > 0);
  const alphaTokens = config.alphaTokens;
  let mode = null, selected = "classic", persistent = true, library = [], libraryError = "";
  let painted = [];
  const lookup = id => builtin(id) || library.find(theme => theme.id === id);
  const resolved = (theme, scheme) => ({ ...builtin(theme.layout).palettes[scheme], ...theme.palettes[scheme] });
  const luminance = color => {
    const rgb = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  };
  const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
  const validate = value => {
    if (!exactKeys(value, ["format", "version", "id", "name", "description", "author", "layout", "palettes", "metrics"]) ||
      !required(value, ["format", "version", "id", "name", "layout", "palettes", "metrics"]) || value.format !== "hopya-theme" || value.version !== 1)
      throw new Error("Expected a hopya-theme version 1 document with only supported fields.");
    if (typeof value.id !== "string" || !/^[a-z][a-z0-9-]{0,47}$/.test(value.id)) throw new Error("Theme ID must be 1–48 lowercase letters, digits or hyphens, starting with a letter.");
    if (!text(value.name, config.limits.name, true) || (Object.hasOwn(value, "description") && !text(value.description, config.limits.description)) ||
      (Object.hasOwn(value, "author") && !text(value.author, config.limits.author))) throw new Error("Theme name or description/author is missing or too long.");
    if (!["classic", "next", "barebones"].includes(value.layout)) throw new Error("Choose classic, next or barebones as the base layout.");
    if (!exactKeys(value.palettes, ["light", "dark"]) || !required(value.palettes, ["light", "dark"])) throw new Error("Provide separate light and dark palette objects.");
    for (const scheme of ["light", "dark"]) {
      const palette = value.palettes[scheme];
      if (!exactKeys(palette, config.tokens)) throw new Error("Palette contains an unknown token. Arbitrary CSS is not supported.");
      for (const [key, color] of Object.entries(palette)) {
        if (typeof color !== "string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color) || (color.length === 9 && !alphaTokens.includes(key)))
          throw new Error("Use six-digit hex colors; only scrim, sidebar-line and Next menu layers support eight-digit alpha colors.");
      }
    }
    const metrics = value.metrics;
    if (!exactKeys(metrics, ["controlRadius", "panelRadius", "popoverRadius", "elevation", "font"])) throw new Error("Metrics contains an unsupported setting.");
    for (const [key, max] of [["controlRadius", 16], ["panelRadius", 24], ["popoverRadius", 24]]) {
      if (Object.hasOwn(metrics, key) && (!Number.isInteger(metrics[key]) || metrics[key] < 0 || metrics[key] > max)) throw new Error("Theme radii must be bounded whole numbers (controls 0–16; panels/popovers 0–24).");
    }
    if (Object.hasOwn(metrics, "elevation") && !["none", "subtle", "raised"].includes(metrics.elevation)) throw new Error("Elevation must be none, subtle or raised.");
    if (Object.hasOwn(metrics, "font") && !["system", "serif", "mono"].includes(metrics.font)) throw new Error("Font must be system, serif or mono. Remote fonts are not supported.");
    for (const scheme of ["light", "dark"]) {
      const palette = resolved(value, scheme);
      for (const [foreground, background, minimum] of [["ink", "surface", 4.5], ["ink", "paper", 4.5], ["ink-soft", "surface", 4.5], ["sidebar-ink", "sidebar", 4.5], ["on-signal", "signal", 4.5], ["focus", "paper", 3], ["focus", "surface", 3], ["focus", "sidebar", 3]]) {
        if (contrast(palette[foreground], palette[background]) < minimum) throw new Error(scheme + ": " + foreground + " / " + background + " needs at least " + minimum + ":1 contrast.");
      }
    }
    const result = clone(value);
    result.name = result.name.trim();
    for (const palette of Object.values(result.palettes)) for (const key of Object.keys(palette)) palette[key] = palette[key].toLowerCase();
    if (bytes(JSON.stringify(result)) > config.limits.fileBytes) throw new Error("Theme exceeds the 64 KiB file limit.");
    return result;
  };
  const parseTheme = content => {
    if (typeof content !== "string" || bytes(content) > config.limits.fileBytes) throw new Error("Import one theme JSON file up to 64 KiB.");
    let value;
    try { value = JSON.parse(content); } catch { throw new Error("Theme file is not valid JSON."); }
    return validate(value);
  };
  const readLibrary = () => {
    const raw = localStorage.getItem(config.libraryKey);
    if (raw === null) return [];
    if (bytes(raw) > config.limits.libraryBytes) throw new Error("Saved theme library is too large.");
    const value = JSON.parse(raw);
    if (!Array.isArray(value) || value.length > config.limits.customThemes) throw new Error("Saved theme library is invalid.");
    const themes = value.map(validate), ids = new Set();
    for (const theme of themes) {
      if (builtin(theme.id) || ids.has(theme.id)) throw new Error("Saved theme IDs conflict.");
      ids.add(theme.id);
    }
    return themes;
  };
  const loadLibrary = () => {
    try { library = readLibrary(); libraryError = ""; }
    catch { library = []; libraryError = "Saved custom themes could not be read. They have not been overwritten. Export any open draft before resetting the custom theme library."; }
  };
  try {
    loadLibrary();
    const storedMode = localStorage.getItem(modeKey);
    if (validMode(storedMode)) mode = storedMode;
    const storedVisual = localStorage.getItem(visualKey);
    if (lookup(storedVisual)) selected = storedVisual;
  } catch { persistent = false; }

  const paint = (property, value) => { root.style.setProperty(property, value); painted.push(property); };
  const apply = () => {
    const scheme = mode || (media.matches ? "dark" : "light");
    const theme = lookup(selected) || builtin("classic");
    selected = theme.id;
    for (const property of painted) root.style.removeProperty(property);
    painted = [];
    for (const key of ["themeControlRadius", "themePanelRadius", "themePopoverRadius"]) delete root.dataset[key];
    if (mode) root.dataset.theme = mode;
    else delete root.dataset.theme;
    // Keep the existing skin selectors; activeTheme is the extensible identity.
    root.dataset.visualTheme = theme.layout;
    root.dataset.activeTheme = selected;
    if (!builtin(selected) || selected === "barebones") root.dataset.customTheme = "true";
    else delete root.dataset.customTheme;
    root.dataset.colorScheme = scheme;
    root.dataset.appearancePersistence = persistent ? "saved" : "unavailable";
    // Built-ins and imported themes use the same token path. CSS holds the
    // structural skins and no-JavaScript fallback, not a second editable palette.
    {
      for (const [key, color] of Object.entries(resolved(theme, scheme))) paint("--" + key, color);
      const metrics = { ...builtin(theme.layout).metrics, ...theme.metrics };
      if (metrics.controlRadius !== undefined) {
        root.dataset.themeControlRadius = "true";
        paint("--theme-control-radius", metrics.controlRadius + "px"); paint("--control-radius", metrics.controlRadius + "px"); paint("--select-radius", metrics.controlRadius + "px");
      }
      if (metrics.panelRadius !== undefined) { root.dataset.themePanelRadius = "true"; paint("--theme-panel-radius", metrics.panelRadius + "px"); }
      if (metrics.popoverRadius !== undefined) { root.dataset.themePopoverRadius = "true"; paint("--popover-radius", metrics.popoverRadius + "px"); }
      if (metrics.elevation !== undefined) {
        const shadow = metrics.elevation === "none" ? "none" : metrics.elevation === "subtle" ? "0 1px 3px #0000001a" : "0 6px 18px #00000033";
        for (const property of ["--shadow", "--popover-shadow", "--next-control-shadow", "--next-pill-shadow", "--next-card-shadow", "--document-sheet-shadow"]) paint(property, shadow);
      }
      if (metrics.font !== undefined) paint("font-family", metrics.font === "serif" ? "Georgia, serif" : metrics.font === "mono" ? "ui-monospace, monospace" : 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif');
    }
    root.style.colorScheme = scheme;
    document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", scheme);
    window.dispatchEvent(new Event("hopya-theme-change"));
  };
  const savePreference = (key, value) => {
    try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); persistent = true; }
    catch { persistent = false; }
  };
  const persistLibrary = next => {
    const raw = JSON.stringify(next);
    if (bytes(raw) > config.limits.libraryBytes) throw new Error("Theme library exceeds 256 KiB. Export and remove a custom theme first.");
    try { localStorage.setItem(config.libraryKey, raw); }
    catch { persistent = false; apply(); throw new Error("Browser storage is unavailable or full. Your draft is retained; export it as a backup."); }
    library = next; libraryError = ""; persistent = true;
    if (!lookup(selected)) { selected = "classic"; savePreference(visualKey, selected); }
    apply();
  };
  const freshLibrary = () => {
    try { return readLibrary(); }
    catch { throw new Error("The saved theme library cannot be changed safely. Export your draft before resetting it."); }
  };
  const uniqueId = (id, themes) => {
    const base = id.slice(0, 38);
    let candidate = id, suffix = 1;
    while (builtin(candidate) || themes.some(theme => theme.id === candidate)) candidate = base + "-copy-" + suffix++;
    return candidate;
  };
  window.hopyaAppearance = {
    snapshot: () => clone({ themes: [...config.builtins.map(theme => ({ ...theme, builtin: true })), ...library.map(theme => ({ ...theme, builtin: false }))], selected, persistent, libraryError }),
    parseTheme,
    exportTheme: id => { const theme = lookup(id); if (!theme) throw new Error("Theme is no longer available."); return JSON.stringify(validate(theme), null, 2) + "\n"; },
    // A draft backup may contain unfinished values. It is never applied here;
    // import/save still require full validation before touching the catalogue.
    exportDraft: theme => {
      const raw = JSON.stringify(theme, null, 2);
      if (typeof raw !== "string" || bytes(raw) + 1 > config.limits.fileBytes) throw new Error("Draft exceeds the 64 KiB export limit.");
      return raw + "\n";
    },
    importTheme: content => {
      const theme = parseTheme(content), next = freshLibrary();
      if (next.length >= config.limits.customThemes) throw new Error("Keep at most 12 custom themes. Export and remove one before importing another.");
      const id = uniqueId(theme.id, next);
      const imported = { ...theme, id, name: id === theme.id ? theme.name : theme.name.slice(0, 73) + " (copy)" };
      persistLibrary([...next, imported]);
      return clone(imported);
    },
    draftTheme: (id, duplicate = false) => {
      const theme = lookup(id);
      if (!theme) throw new Error("Theme is no longer available.");
      if (!builtin(id) && !duplicate) return { theme: clone(theme), baseline: JSON.stringify(theme) };
      return { theme: { ...clone(theme), id: uniqueId(id, library), name: theme.name.slice(0, 73) + " (copy)" }, baseline: null };
    },
    saveTheme: (value, baseline) => {
      const theme = validate(value), next = freshLibrary();
      if (builtin(theme.id)) throw new Error("Built-in themes are read-only. Create a copy instead.");
      const index = next.findIndex(existing => existing.id === theme.id);
      if ((index < 0 && baseline !== null) || (index >= 0 && JSON.stringify(next[index]) !== baseline)) throw new Error("This theme changed or was removed in another tab. Export your draft or cancel and reopen the editor before saving.");
      if (index < 0 && next.length >= config.limits.customThemes) throw new Error("Keep at most 12 custom themes. Export and remove one first.");
      if (index < 0) next.push(theme); else next[index] = theme;
      persistLibrary(next);
      return clone(theme);
    },
    removeTheme: id => {
      if (builtin(id)) throw new Error("Built-in themes cannot be removed.");
      persistLibrary(freshLibrary().filter(theme => theme.id !== id));
    },
    resetLibrary: () => {
      try { localStorage.removeItem(config.libraryKey); } catch { throw new Error("Browser storage is unavailable; the theme library could not be reset."); }
      library = []; libraryError = ""; persistent = true;
      if (!builtin(selected)) { selected = "classic"; savePreference(visualKey, selected); }
      apply();
    },
  };
  apply();
  media.addEventListener("change", () => { if (!mode) apply(); });
  window.addEventListener("hopya-theme-preference", event => {
    if (event.detail !== null && !validMode(event.detail)) return;
    mode = event.detail; savePreference(modeKey, mode); apply();
  });
  window.addEventListener("hopya-visual-theme-preference", event => {
    if (typeof event.detail !== "string" || !lookup(event.detail)) return;
    selected = event.detail; savePreference(visualKey, selected); apply();
  });
  window.addEventListener("storage", event => {
    try { if (event.storageArea !== localStorage) return; } catch { return; }
    if (![modeKey, visualKey, config.libraryKey, null].includes(event.key)) return;
    if (event.key === config.libraryKey || event.key === null) loadLibrary();
    if (event.key === modeKey || event.key === null) mode = validMode(event.newValue) ? event.newValue : null;
    if (event.key === visualKey || event.key === null) selected = lookup(event.newValue) ? event.newValue : "classic";
    apply();
  });
})();`;
