import { useId, useState } from "react";
import { api, ApiError, message, type TableColumn } from "../lib/api";
import { statusStyle } from "../lib/project-statuses";
import { ErrorNotice, Modal } from "./Shared";
import SolidIcon from "./SolidIcon";
import { Badge } from "./ObsidianBadge";

type OptionDraft = { key: number; name: string; color: string };
const defaultColor = "#64748b";

export function tableOptionColor(column: TableColumn, value: string): string {
  const color = column.optionColors?.[value];
  return typeof color === "string" ? color : defaultColor;
}

export function tableOptionDrafts(column?: TableColumn): OptionDraft[] {
  return (column?.options ?? [""]).map((name, key) => ({ key, name, color: column ? tableOptionColor(column, name) : defaultColor }));
}

export function tableOptionsInput(drafts: OptionDraft[]) {
  const options = drafts.map(option => option.name.trim());
  if (!options.length || options.length > 100 || options.some(name => !name || name.length > 120)) throw new Error("Enter between 1 and 100 option names, up to 120 characters each.");
  if (new Set(options).size !== options.length) throw new Error("Each option needs a unique name.");
  if (drafts.some(option => !/^#[0-9a-f]{6}$/i.test(option.color))) throw new Error("Choose a valid color for each option.");
  return { options, optionColors: Object.fromEntries(drafts.map((option, index) => [options[index]!, option.color.toLowerCase()])) };
}

export function TableSelectBadge({ value, color }: { value: string; color?: string }) {
  return <Badge className="status status-badge table-select-badge" style={statusStyle(color ?? defaultColor)}><i aria-hidden="true" /><span>{value}</span></Badge>;
}

export function TableSelectOptions({ value, onChange, disabled = false }: {
  value: OptionDraft[]; onChange: (options: OptionDraft[]) => void; disabled?: boolean;
}) {
  const id = useId();
  function update(key: number, patch: Partial<OptionDraft>) {
    onChange(value.map(option => option.key === key ? { ...option, ...patch } : option));
  }
  return <fieldset className="table-select-options bare-fieldset" disabled={disabled}>
    <legend>Select options</legend>
    <div className="table-select-option-list">{value.map((option, index) => <div className="table-select-option-row" key={option.key}>
      <label className="table-select-option-name" htmlFor={`${id}-${option.key}`}>Option {index + 1}
        <input id={`${id}-${option.key}`} value={option.name} maxLength={120} required placeholder="Option name" onChange={event => update(option.key, { name: event.target.value })} />
      </label>
      <label className="table-select-option-color">Color<input type="color" aria-label={`Option ${index + 1} color`} value={option.color} onChange={event => update(option.key, { color: event.target.value })} /></label>
      <button type="button" className="table-select-option-remove" disabled={value.length <= 1} aria-label={`Remove option ${index + 1}`} title="Remove option" onClick={() => {
        const next = value.filter(row => row.key !== option.key);
        onChange(next);
        requestAnimationFrame(() => document.getElementById(`${id}-${next[Math.min(index, next.length - 1)]!.key}`)?.focus());
      }}><SolidIcon name="x" /></button>
      <div className="table-select-option-preview"><TableSelectBadge value={option.name.trim() || "Option preview"} color={option.color} /></div>
    </div>)}</div>
    <button type="button" className="table-select-option-add" disabled={value.length >= 100} onClick={() => {
      const key = Math.max(-1, ...value.map(option => option.key)) + 1;
      onChange([...value, { key, name: "", color: defaultColor }]);
      requestAnimationFrame(() => document.getElementById(`${id}-${key}`)?.focus());
    }}><SolidIcon name="plus" /> Add option</button>
    <p className="view-help">Up to 100 options. Colors appear on badges in the Table.</p>
  </fieldset>;
}

export function TableSelectOptionsDialog({ column, tablePath, onUpdated, onClose }: {
  column: TableColumn; tablePath: string; onUpdated: (column: TableColumn) => void; onClose: () => void;
}) {
  const [baseline, setBaseline] = useState(column);
  const [drafts, setDrafts] = useState(() => tableOptionDrafts(column));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);

  async function reload() {
    if (busy || !window.confirm("Discard your option changes and load the current options?")) return;
    setBusy(true); setError("");
    try {
      const columns = await api<TableColumn[]>(`${tablePath}/columns`);
      const current = columns.find(entry => entry.id === column.id);
      if (!current) throw new Error("This column no longer exists.");
      setBaseline(current); setDrafts(tableOptionDrafts(current)); setConflict(false); onUpdated(current);
    } catch (cause) { setError(message(cause)); }
    finally { setBusy(false); }
  }

  return <Modal title={`Edit options · ${baseline.name}`} className="table-select-options-dialog" onClose={() => { if (!busy) onClose(); }}>
    <form className="stack" onSubmit={async event => {
      event.preventDefault(); if (busy) return;
      let input: ReturnType<typeof tableOptionsInput>;
      try { input = tableOptionsInput(drafts); }
      catch (cause) { setError(message(cause)); return; }
      setBusy(true); setError(""); setConflict(false);
      try {
        const updated = await api<TableColumn>(`${tablePath}/columns/${column.id}`, "PATCH", { ...input, expectedUpdatedAt: baseline.updatedAt });
        onUpdated(updated); onClose();
      } catch (cause) {
        setError(`${message(cause)}. Your option changes are kept.`);
        setConflict(cause instanceof ApiError && cause.status === 409);
      } finally { setBusy(false); }
    }}>
      <ErrorNotice error={error} />
      <TableSelectOptions value={drafts} onChange={setDrafts} disabled={busy} />
      <p className="view-help">Options used by records must keep their names. You can change their colors or add new options.</p>
      {conflict && <button type="button" disabled={busy} onClick={() => void reload()}>Reload current options</button>}
      <div className="modal-actions"><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="primary" disabled={busy}>{busy ? "Saving…" : "Save options"}</button></div>
    </form>
  </Modal>;
}
