/* Next-derived palettes adapt ObsidianUI Dashboard Shell.
   Copyright (c) 2026 ObsidianUI — MIT; see THIRD_PARTY_NOTICES.md. */
export const THEME_LIMITS = { fileBytes: 65536, libraryBytes: 262144, customThemes: 12, name: 80, description: 500, author: 120 } as const;
export const THEME_LIBRARY_KEY = "hopya-custom-themes-v1";
export const THEME_ALPHA_TOKENS = ["scrim", "sidebar-line", "next-menu", "next-menu-highlight"] as const;

export const THEME_TOKEN_GROUPS = [
  { name: "Accents", tokens: ["signal", "signal-hover", "signal-text", "on-signal", "signal-wash", "signal-wash-line", "focus"] },
  { name: "Surfaces and text", tokens: ["ink", "ink-soft", "ink-faint", "paper", "surface", "soft", "wash", "line", "wash-line", "field-line", "scrim"] },
  { name: "Sidebar", tokens: ["sidebar", "sidebar-ink", "sidebar-soft", "sidebar-bright", "sidebar-active", "sidebar-line", "sidebar-signal", "sidebar-signal-text"] },
  { name: "Feedback and schedules", tokens: ["danger", "danger-wash", "danger-line", "ok", "ok-wash", "ok-line", "bar-ink", "bar-line", "bar-bg"] },
  { name: "Default status indicators", tokens: ["status-backlog", "status-todo", "status-in_progress", "status-review", "status-done", "dot-todo", "dot-in_progress", "dot-review", "dot-done"] },
  { name: "Documents", tokens: ["document-canvas", "document-sheet", "document-sheet-line"] },
  { name: "Next layout details", tokens: ["next-menu", "next-menu-highlight", "next-data-header", "next-row-hover"] },
] as const;
export type ThemeToken = (typeof THEME_TOKEN_GROUPS)[number]["tokens"][number];
export type ThemePalette = Partial<Record<ThemeToken, string>>;
export type ThemeLayout = "classic" | "next" | "barebones";
export type ThemeMetrics = {
  controlRadius?: number;
  panelRadius?: number;
  popoverRadius?: number;
  elevation?: "none" | "subtle" | "raised";
  font?: "system" | "serif" | "mono";
};
export type ThemeDocument = {
  format: "hopya-theme";
  version: 1;
  id: string;
  name: string;
  description?: string;
  author?: string;
  layout: ThemeLayout;
  palettes: { light: ThemePalette; dark: ThemePalette };
  metrics: ThemeMetrics;
};

const classicLight: ThemePalette = {
  signal: "#ff7a00", "signal-hover": "#ff8a1f", "signal-text": "#b54a00", "on-signal": "#050505", "signal-wash": "#fff1e3", "signal-wash-line": "#f6dfc2",
  ink: "#1c1c1f", "ink-soft": "#56565b", "ink-faint": "#6d6d68", paper: "#ffffff", surface: "#ffffff", soft: "#f2f2ee", line: "#e3e3dd", "field-line": "#eda45f", focus: "#b54a00", wash: "#f6f6f4", "wash-line": "#d8d8d2",
  "bar-ink": "#5a5a64", "bar-line": "#d5d5cf", "bar-bg": "#f2f2ee", sidebar: "#141414", "sidebar-ink": "#d9d9d5", "sidebar-soft": "#a4a49f", "sidebar-bright": "#f2f2ee", "sidebar-active": "#2a2a26", "sidebar-line": "#ffffff1a", "sidebar-signal": "#b54a00", "sidebar-signal-text": "#b54a00",
  "status-backlog": "#6a6a64", "status-todo": "#5a5a64", "status-in_progress": "#7a5c1e", "status-review": "#4a6a7a", "status-done": "#3e6951", "dot-todo": "#a8a8b4", "dot-in_progress": "#c3a569", "dot-review": "#9e9db8", "dot-done": "#a8c6b3",
  danger: "#b03436", "danger-wash": "#fdf0ef", "danger-line": "#f0d4d1", ok: "#3b6b53", "ok-wash": "#eff5f1", "ok-line": "#d4e5d9", scrim: "#1c1c1fb3", "document-canvas": "#e9e9e5", "document-sheet": "#ffffff", "document-sheet-line": "#d6d6d0",
};
const classicDark: ThemePalette = {
  ...classicLight, "signal-text": "#ff9a3d", focus: "#ffa552", "signal-wash": "#2a2016", "signal-wash-line": "#4a3822",
  ink: "#f2f2ee", "ink-soft": "#a6a6a1", "ink-faint": "#9a9a95", paper: "#0a0a0a", surface: "#141414", soft: "#141414", line: "#2e2e2e", "field-line": "#b56a28", wash: "#1c1c1a", "wash-line": "#3a3a38",
  "bar-ink": "#d9b25e", "bar-line": "#4a3a20", "bar-bg": "#2a2516", sidebar: "#202020", "sidebar-line": "#484848", "sidebar-active": "#343432", "sidebar-signal": "#ff9a3d", "sidebar-signal-text": "#ff9a3d",
  "status-backlog": "#8a8f9e", "status-todo": "#9a9ab8", "status-in_progress": "#d9b25e", "status-review": "#8fb3c9", "status-done": "#8fc7a4",
  danger: "#ff8f8f", "danger-wash": "#2e1a1a", "danger-line": "#5a3232", ok: "#8fc7a4", "ok-wash": "#16241d", "ok-line": "#2e4a3a", scrim: "#000000c4", "document-canvas": "#0f0f0f", "document-sheet": "#1b1b1a", "document-sheet-line": "#353532",
};
const nextLight: ThemePalette = {
  ...classicLight, signal: "#2563eb", "signal-hover": "#1d4ed8", "signal-text": "#1d4ed8", "on-signal": "#f9fbff", "signal-wash": "#eff4ff", "signal-wash-line": "#cbd9fc",
  ink: "#161616", "ink-soft": "#5c5c5c", "ink-faint": "#707070", soft: "#f4f4f4", line: "#e7e7e7", "field-line": "#d6d6d6", focus: "#2563eb", wash: "#fafafa", "wash-line": "#d6d6d6",
  "bar-ink": "#5c5c5c", "bar-line": "#d6d6d6", "bar-bg": "#f4f4f4", sidebar: "#fafafa", "sidebar-ink": "#5c5c5c", "sidebar-soft": "#707070", "sidebar-bright": "#161616", "sidebar-active": "#efefef", "sidebar-line": "#e7e7e7", "sidebar-signal": "#2563eb", "sidebar-signal-text": "#1d4ed8",
  danger: "#b4232e", "danger-wash": "#fff1f2", "danger-line": "#f2c9ce", ok: "#16703b", "ok-wash": "#edf8f0", "ok-line": "#c4e8cf", scrim: "#16161699", "document-canvas": "#f4f4f4", "document-sheet-line": "#e7e7e7",
};
const nextDark: ThemePalette = {
  ...classicDark, signal: "#2563eb", "signal-hover": "#1d4ed8", "signal-text": "#93b4ff", "on-signal": "#f9fbff", "signal-wash": "#1c2944", "signal-wash-line": "#344b78",
  ink: "#f9fbff", "ink-soft": "#a8a8a8", "ink-faint": "#969696", paper: "#161616", surface: "#1e1e1e", soft: "#242424", line: "#303030", "field-line": "#484848", focus: "#93b4ff", wash: "#1a1a1a", "wash-line": "#393939",
  "bar-ink": "#a8a8a8", "bar-line": "#393939", "bar-bg": "#242424", sidebar: "#171717", "sidebar-ink": "#a8a8a8", "sidebar-soft": "#969696", "sidebar-bright": "#f9fbff", "sidebar-active": "#2a2a2a", "sidebar-line": "#303030", "sidebar-signal": "#93b4ff", "sidebar-signal-text": "#93b4ff",
  danger: "#f97373", "danger-wash": "#301c1e", "danger-line": "#633238", ok: "#82d9a0", "ok-wash": "#182b20", "ok-line": "#315840", scrim: "#000000b3", "document-canvas": "#141414", "document-sheet": "#1e1e1e", "document-sheet-line": "#393939",
};

export const BUILTIN_THEMES: readonly ThemeDocument[] = [
  { format: "hopya-theme", version: 1, id: "classic", name: "Hopya Classic", description: "The original Hopya. Warm orange accents and a contrasting sidebar.", layout: "classic", palettes: { light: classicLight, dark: classicDark }, metrics: {} },
  { format: "hopya-theme", version: 1, id: "next", name: "Hopya Next", description: "ObsidianUI dashboard styling. Neutral surfaces, blue accents and layered controls.", layout: "next", palettes: { light: nextLight, dark: nextDark }, metrics: {} },
  { format: "hopya-theme", version: 1, id: "barebones", name: "Hopya Barebones", description: "A minimal neutral starting point. No decorative shadows or rounded panels. Download, edit and import it to make your own.", layout: "barebones", palettes: {
    light: { ...nextLight, signal: "#334155", "signal-hover": "#1e293b", "signal-text": "#334155", "signal-wash": "#f1f5f9", "signal-wash-line": "#cbd5e1", focus: "#334155", "sidebar-signal": "#334155", "sidebar-signal-text": "#334155", "field-line": "#8b8b8b" },
    dark: { ...nextDark, signal: "#cbd5e1", "signal-hover": "#e2e8f0", "signal-text": "#cbd5e1", "on-signal": "#161616", "signal-wash": "#242424", "signal-wash-line": "#484848", focus: "#cbd5e1", "sidebar-signal": "#cbd5e1", "sidebar-signal-text": "#cbd5e1", "field-line": "#737373" },
  }, metrics: { controlRadius: 0, panelRadius: 0, popoverRadius: 0, elevation: "none", font: "system" } },
];

export type ThemeSnapshot = { themes: (ThemeDocument & { builtin: boolean })[]; selected: string; persistent: boolean; libraryError: string };
export type ThemeDraft = { theme: ThemeDocument; baseline: string | null };
export interface AppearanceRuntime {
  snapshot(): ThemeSnapshot;
  parseTheme(text: string): ThemeDocument;
  exportTheme(id: string): string;
  exportDraft(theme: ThemeDocument): string;
  importTheme(text: string): ThemeDocument;
  draftTheme(id: string, duplicate?: boolean): ThemeDraft;
  saveTheme(theme: ThemeDocument, baseline: string | null): ThemeDocument;
  removeTheme(id: string): void;
  resetLibrary(): void;
}
declare global { interface Window { hopyaAppearance: AppearanceRuntime } }
