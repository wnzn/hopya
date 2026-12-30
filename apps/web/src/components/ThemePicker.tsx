import { useEffect, useId, useRef, useState, type CSSProperties, type SubmitEvent } from "react";
import { BUILTIN_THEMES, THEME_LIMITS, THEME_TOKEN_GROUPS, type ThemeDraft, type ThemeDocument, type ThemeMetrics, type ThemeSnapshot, type ThemeToken } from "../lib/theme-definitions";
import { ErrorNotice } from "./Shared";
import Select from "./Select";

function downloadTheme(content: string, id: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = `hopya-${/^[a-z][a-z0-9-]{0,47}$/.test(id) ? id : "draft"}.theme.json`; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ThemePicker() {
  const id = useId();
  const [snapshot, setSnapshot] = useState<ThemeSnapshot>({ themes: BUILTIN_THEMES.map(theme => ({ ...theme, builtin: true })), selected: "classic", persistent: true, libraryError: "" });
  const [draft, setDraft] = useState<ThemeDraft | null>(null);
  const [scheme, setScheme] = useState<"light" | "dark">("light");
  const [displayScheme, setDisplayScheme] = useState<"light" | "dark">("light");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    mounted.current = true;
    const sync = () => {
      setSnapshot(window.hopyaAppearance.snapshot());
      setDisplayScheme(document.documentElement.dataset.colorScheme === "dark" ? "dark" : "light");
    };
    sync();
    window.addEventListener("hopya-theme-change", sync);
    return () => { mounted.current = false; window.removeEventListener("hopya-theme-change", sync); };
  }, []);
  useEffect(() => { if (draft) heading.current?.focus(); }, [Boolean(draft)]);
  const selected = snapshot.themes.find(theme => theme.id === snapshot.selected) ?? snapshot.themes[0]!;
  const base = draft && BUILTIN_THEMES.find(theme => theme.id === draft.theme.layout)!;
  function attempt(action: () => void) {
    setError(""); setSuccess("");
    try { action(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Theme change failed."); }
  }
  function edit(duplicate = false) {
    attempt(() => { setDraft(window.hopyaAppearance.draftTheme(selected.id, duplicate)); setScheme(displayScheme); });
  }
  function closeEditor() {
    setDraft(null); setError("");
    requestAnimationFrame(() => editButton.current?.focus());
  }
  function change(patch: Partial<ThemeDocument>) { setDraft(current => current && ({ ...current, theme: { ...current.theme, ...patch } })); }
  function color(token: ThemeToken, value: string) {
    setDraft(current => {
      if (!current) return current;
      const palette = { ...current.theme.palettes[scheme] };
      if (value === "") delete palette[token]; else palette[token] = value;
      return { ...current, theme: { ...current.theme, palettes: { ...current.theme.palettes, [scheme]: palette } } };
    });
  }
  function metric(key: keyof ThemeMetrics, value: string) {
    setDraft(current => {
      if (!current) return current;
      const metrics = { ...current.theme.metrics };
      if (value === "") delete metrics[key];
      else Object.assign(metrics, { [key]: key.endsWith("Radius") ? Number(value) : value });
      return { ...current, theme: { ...current.theme, metrics } };
    });
  }
  async function importFile(file?: File) {
    if (!file || busy || draft) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      if (file.size > THEME_LIMITS.fileBytes) throw new Error("Import one theme JSON file up to 64 KiB.");
      const content = await file.text();
      if (!mounted.current) return;
      const theme = window.hopyaAppearance.importTheme(content);
      setSuccess(`Imported ${theme.name}. Select it to apply it. Existing themes were not overwritten.`);
    } catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : "Theme import failed."); }
    finally { if (mounted.current) setBusy(false); }
  }
  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    attempt(() => {
      const theme = window.hopyaAppearance.saveTheme(draft.theme, draft.baseline);
      window.dispatchEvent(new CustomEvent("hopya-visual-theme-preference", { detail: theme.id }));
      setDraft(null); setSuccess(`Saved and applied ${theme.name}.`);
      requestAnimationFrame(() => editButton.current?.focus());
    });
  }

  return (
    <div className="stack theme-manager">
      <fieldset className="theme-picker" aria-describedby={`${id}-help`}>
        <legend>Interface theme</legend>
        <div className="theme-picker-options">
          {snapshot.themes.map(theme => {
            const palette = { ...BUILTIN_THEMES.find(base => base.id === theme.layout)!.palettes[displayScheme], ...theme.palettes[displayScheme] };
            const preview = { "--preview-bg": palette.paper, "--preview-side": palette.sidebar, "--preview-side-line": palette["sidebar-soft"], "--preview-line": palette.line, "--preview-wash": palette.soft, "--preview-accent": palette.signal } as CSSProperties;
            return <label key={theme.id} className={`theme-option${snapshot.selected === theme.id ? " is-selected" : ""}`}>
              <span className={`theme-preview theme-preview-${theme.layout}`} style={preview} aria-hidden="true">
                <span className="theme-preview-sidebar"><i /><i /><i /><i /></span>
                <span className="theme-preview-main">
                  <span className="theme-preview-heading"><i /><b /></span>
                  <span className="theme-preview-tabs"><i /><i /><i /></span>
                  <span className="theme-preview-rows"><i /><i /><i /></span>
                </span>
              </span>
              <span className="theme-option-title">
                <input type="radio" name={`${id}-theme`} value={theme.id} checked={snapshot.selected === theme.id} disabled={busy || !!draft}
                  onChange={() => window.dispatchEvent(new CustomEvent("hopya-visual-theme-preference", { detail: theme.id }))}
                  aria-describedby={`${id}-${theme.id}-description`} />
                <strong>{theme.name}</strong>
              </span>
              <span className="theme-option-description" id={`${id}-${theme.id}-description`}>{theme.description || (theme.builtin ? "Built-in theme" : "Custom theme")}</span>
              <small className="theme-option-origin">{theme.builtin ? "Built-in · create a copy to edit" : "Custom · editable"}</small>
            </label>;
          })}
        </div>
        <p className="muted" id={`${id}-help`} role="status">
          {snapshot.persistent ? "Saved in this browser. Themes keep your work and color mode intact. Export custom themes as a backup."
            : "Browser storage is unavailable. Appearance changes may not survive navigation. Export your draft before leaving."}
        </p>
      </fieldset>
      <ErrorNotice error={snapshot.libraryError || (!draft ? error : "")} />
      {success && <p className="notice success" role="status">{success}</p>}
      <div className="theme-manager-actions">
        <button type="button" ref={editButton} disabled={busy || !!draft} onClick={() => edit()}>{selected.builtin ? "Create a theme" : "Edit theme"}</button>
        {!selected.builtin && <button type="button" disabled={busy || !!draft} onClick={() => edit(true)}>Duplicate theme</button>}
        <button type="button" disabled={busy || !!draft} onClick={() => attempt(() => downloadTheme(window.hopyaAppearance.exportTheme(selected.id), selected.id))}>Export theme</button>
        {!selected.builtin && <button type="button" className="danger" disabled={busy || !!draft} onClick={() => {
          if (window.confirm(`Remove "${selected.name}" from this browser? Export it first if you want a backup. Tasks are not affected.`)) attempt(() => window.hopyaAppearance.removeTheme(selected.id));
        }}>Remove theme</button>}
        <a href="/themes/barebones.json" download="hopya-barebones.theme.json">Download barebones template</a>
        <a href="/themes/schema.json">Theme JSON schema</a>
      </div>
      <label>Import theme JSON
        <input type="file" accept="application/json,.json" disabled={busy || !!draft} onChange={event => {
          const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void importFile(file);
        }} />
        <small>Version 1, up to 64 KiB. Import always creates a copy if an ID already exists. Up to {THEME_LIMITS.customThemes} custom themes.</small>
      </label>
      {snapshot.libraryError && <button type="button" disabled={busy || !!draft} onClick={() => {
        if (window.confirm("Reset only this browser’s custom theme library? Existing custom themes will be removed. Export any draft first. Built-in themes and tasks are not affected.")) attempt(() => window.hopyaAppearance.resetLibrary());
      }}>Reset custom theme library</button>}
      {draft && <form className="theme-editor stack" onSubmit={save}>
        <h3 ref={heading} tabIndex={-1}>Edit {draft.theme.name}</h3>
        <p className="muted">Changes apply only after Save and use. Blank tokens inherit the base layout. Both palettes are included in exports. Core text pairs need 4.5:1 contrast; focus needs 3:1 against the main and sidebar surfaces. Export draft also backs up unfinished values; fix validation errors before importing that file.</p>
        <div className="form-grid">
          <label>Theme name<input value={draft.theme.name} required maxLength={THEME_LIMITS.name} onChange={event => change({ name: event.target.value })} /></label>
          <label>Theme ID<input value={draft.theme.id} required pattern="[a-z][a-z0-9-]{0,47}" maxLength={48} readOnly={draft.baseline !== null} onChange={event => change({ id: event.target.value })} /></label>
          <label>Description<textarea value={draft.theme.description ?? ""} maxLength={THEME_LIMITS.description} onChange={event => change({ description: event.target.value })} /></label>
          <label>Author (optional)<input value={draft.theme.author ?? ""} maxLength={THEME_LIMITS.author} onChange={event => change({ author: event.target.value })} /></label>
          <label>Base layout<Select value={draft.theme.layout} onChange={event => change({ layout: event.target.value as ThemeDocument["layout"] })}>
            <option value="classic">Classic</option><option value="next">Next (ObsidianUI)</option><option value="barebones">Barebones</option>
          </Select></label>
          <label>Palette to edit<Select value={scheme} onChange={event => setScheme(event.target.value as "light" | "dark")}><option value="light">Light</option><option value="dark">Dark</option></Select></label>
        </div>
        <details className="theme-editor-group">
          <summary>Shape, elevation and typography</summary>
          <div className="form-grid">
            {(["controlRadius", "panelRadius", "popoverRadius"] as const).map(key => <label key={key}>{key === "controlRadius" ? "Control radius" : key === "panelRadius" ? "Panel radius" : "Popover radius"} (px)
              <input type="number" min={0} max={key === "controlRadius" ? 16 : 24} step={1} value={draft.theme.metrics[key] ?? ""} placeholder="Inherit" onChange={event => metric(key, event.target.value)} />
            </label>)}
            <label>Elevation<Select value={draft.theme.metrics.elevation ?? ""} onChange={event => metric("elevation", event.target.value)}>
              <option value="">Inherit</option><option value="none">None</option><option value="subtle">Subtle</option><option value="raised">Raised</option>
            </Select></label>
            <label>Font<Select value={draft.theme.metrics.font ?? ""} onChange={event => metric("font", event.target.value)}>
              <option value="">Inherit</option><option value="system">System</option><option value="serif">Serif</option><option value="mono">Monospace</option>
            </Select></label>
          </div>
        </details>
        {THEME_TOKEN_GROUPS.map(group => <details className="theme-editor-group" key={group.name}>
          <summary>{group.name}</summary>
          <div className="theme-token-grid">{group.tokens.map(token => {
            const value = draft.theme.palettes[scheme][token] ?? "";
            const inherited = base?.palettes[scheme][token] ?? "";
            const pickerValue = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value || inherited) ? (value || inherited).slice(0, 7) : "#808080";
            return <div className="theme-token-field" key={token}>
              <label htmlFor={`${id}-token-${token}`}>{token}<input id={`${id}-token-${token}`} type="text" value={value} maxLength={9} placeholder={inherited || "Inherited"} spellCheck={false} onChange={event => color(token, event.target.value)} /></label>
              <input type="color" aria-label={`${token} color picker`} value={pickerValue} onChange={event => color(token, event.target.value)} />
            </div>;
          })}</div>
        </details>)}
        <ErrorNotice error={error} />
        <div className="theme-manager-actions">
          <button className="primary" type="submit">Save and use theme</button>
          <button type="button" onClick={() => attempt(() => downloadTheme(window.hopyaAppearance.exportDraft(draft.theme), draft.theme.id))}>Export draft</button>
          <button type="button" onClick={() => { if (window.confirm("Discard this unsaved theme draft?")) closeEditor(); }}>Cancel editing</button>
        </div>
      </form>}
    </div>
  );
}
