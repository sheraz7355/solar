import { useId, useState } from "react";
import { ChevronDown, ChevronUp, ImageOff, Plus, Trash2, Upload } from "lucide-react";
import { contentIcon, contentIcons } from "../../lib/contentIcons";

const inputClass =
  "w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20";
const iconButton =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent";

/** One empty row: same fields as the list's other rows, all blank. */
const emptyRow = (fields) =>
  Object.fromEntries(
    fields.map((f) => [f.key, f.type === "lines" || f.type === "list" ? [] : f.type === "icon" ? "sun" : ""]),
  );

/** Keeps the raw text while typing, so blank lines and half-typed numbers survive. */
function LinesInput({ id, describedBy, value, numeric, onChange }) {
  const [raw, setRaw] = useState((value ?? []).join("\n"));
  const parse = (text) =>
    text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => (numeric ? Number(l.replace(/[^\d.]/g, "")) : l));

  return (
    <textarea
      id={id}
      aria-describedby={describedBy}
      rows={Math.min(Math.max(raw.split("\n").length, 3), 12)}
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value);
        onChange(parse(e.target.value));
      }}
      className={`${inputClass} leading-relaxed`}
    />
  );
}

function ImageInput({ id, label, value, onChange, onPick, isVideo = false }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
        {value && isVideo ? (
          <video src={value} muted playsInline preload="metadata" className="h-full w-full object-cover" />
        ) : value ? (
          <img src={value} alt="" className="max-h-full max-w-full object-contain" />
        ) : (
          <ImageOff className="h-5 w-5 text-gray-400" aria-hidden />
        )}
      </span>
      <button
        id={id}
        type="button"
        onClick={() => onPick((file) => onChange(file.url))}
        className="flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:border-emerald-600 hover:text-emerald-700"
      >
        <Upload className="h-4 w-4" /> {value ? "Change" : isVideo ? "Choose video" : "Choose image"}
      </button>
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label={`Remove ${label}`} className={`${iconButton} !text-red-600 hover:!bg-red-50`}>
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function IconInput({ value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {Object.entries(contentIcons).map(([name, Icon]) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={value === name}
          aria-label={name}
          title={name}
          onClick={() => onChange(name)}
          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
            value === name ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-200 text-gray-600 hover:border-emerald-600"
          }`}
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  );
}

/** A short heading for a collapsed row: its first filled text field. */
function rowTitle(row, field) {
  const key = field.fields.find((f) => !["icon", "image", "lines"].includes(f.type) && row[f.key] !== "" && row[f.key] != null)?.key;
  return key ? String(row[key]) : `New ${field.item}`;
}

function ListInput({ field, value, onChange, onPick }) {
  const rows = value ?? [];
  // Short all-number/text rows stay open as a table-like line; longer ones fold.
  const inline = field.fields.length <= 3 && field.fields.every((f) => !f.type || f.type === "number");
  const [open, setOpen] = useState(null);

  // Rows are keyed by a running id, not position: otherwise deleting or moving
  // one would leave a "lines" box showing its old neighbour's text.
  const [ids, setIds] = useState(() => rows.map((_, i) => i));
  const [nextId, setNextId] = useState(rows.length);

  const commit = (nextRows, nextIds) => {
    setIds(nextIds);
    onChange(nextRows);
  };
  const add = () => {
    commit([...rows, emptyRow(field.fields)], [...ids, nextId]);
    setOpen(nextId);
    setNextId(nextId + 1);
  };
  const remove = (i) => commit(rows.filter((_, n) => n !== i), ids.filter((_, n) => n !== i));
  const move = (i, by) => {
    const swap = (list) => {
      const next = [...list];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    };
    commit(swap(rows), swap(ids));
  };
  const update = (i, key, v) => onChange(rows.map((row, n) => (n === i ? { ...row, [key]: v } : row)));

  const controls = (row, i) => (
    <div className="flex shrink-0 items-center">
      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${rowTitle(row, field)} up`} className={iconButton}>
        <ChevronUp className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ${rowTitle(row, field)} down`} className={iconButton}>
        <ChevronDown className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => remove(i)} aria-label={`Remove ${rowTitle(row, field)}`} className={`${iconButton} !text-red-600 hover:!bg-red-50`}>
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div>
      <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
        {rows.map((row, i) => {
          const id = ids[i];
          if (inline) {
            return (
              <li key={id} className="flex items-end gap-2 p-3">
                <div className="grid flex-1 gap-2 sm:auto-cols-fr sm:grid-flow-col">
                  {field.fields.map((f) => (
                    <ContentField key={f.key} compact field={f} value={row[f.key]} onChange={(v) => update(i, f.key, v)} onPick={onPick} />
                  ))}
                </div>
                {controls(row, i)}
              </li>
            );
          }

          const isOpen = open === id;
          const RowIcon = row.icon ? contentIcon(row.icon) : null;
          const picture = field.fields.find((f) => f.type === "image");
          return (
            <li key={id}>
              <div className="flex items-center gap-1 pr-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : id)}
                  className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left"
                >
                  <ChevronDown className={`h-4 w-4 shrink-0 text-gray-500 transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                  {RowIcon && <RowIcon className="h-4 w-4 shrink-0 text-emerald-600" />}
                  {picture && row[picture.key] && <img src={row[picture.key]} alt="" className="h-8 w-10 shrink-0 object-contain" />}
                  <span className="truncate text-sm font-bold text-gray-800">{rowTitle(row, field)}</span>
                </button>
                {controls(row, i)}
              </div>
              {isOpen && (
                <div className="space-y-4 px-4 pb-5 pt-1 sm:pl-11">
                  {field.fields.map((f) => (
                    <ContentField key={f.key} field={f} value={row[f.key]} onChange={(v) => update(i, f.key, v)} onPick={onPick} />
                  ))}
                </div>
              )}
            </li>
          );
        })}
        {rows.length === 0 && <li className="px-4 py-5 text-sm text-gray-600">Nothing here yet.</li>}
      </ul>
      <button
        type="button"
        onClick={add}
        className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 px-3.5 py-2 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
      >
        <Plus className="h-4 w-4" /> Add {field.item}
      </button>
    </div>
  );
}

/** Renders one field of data/contentSchema.js. */
export default function ContentField({ field, value, onChange, onPick, compact = false }) {
  const id = useId();
  const hintId = field.hint ? `${id}-hint` : undefined;
  const isGroup = field.type === "list" || field.type === "icon";
  const Label = isGroup ? "p" : "label";

  let input;
  if (field.type === "list") {
    input = <ListInput field={field} value={value} onChange={onChange} onPick={onPick} />;
  } else if (field.type === "lines") {
    input = <LinesInput id={id} describedBy={hintId} value={value} numeric={field.numeric} onChange={onChange} />;
  } else if (field.type === "image" || field.type === "video") {
    input = <ImageInput id={id} isVideo={field.type === "video"} label={field.label} value={value} onChange={onChange} onPick={onPick} />;
  } else if (field.type === "icon") {
    input = <IconInput value={value} onChange={onChange} label={field.label} />;
  } else if (field.type === "textarea") {
    input = (
      <textarea
        id={id}
        aria-describedby={hintId}
        rows={field.rows}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} leading-relaxed`}
      />
    );
  } else {
    input = (
      <input
        id={id}
        aria-describedby={hintId}
        type={field.type === "number" ? "number" : "text"}
        {...(field.type === "number" ? { min: 0, step: "any", inputMode: "decimal" } : {})}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    );
  }

  return (
    <div>
      <Label {...(isGroup ? {} : { htmlFor: id })} className={`block font-bold text-gray-800 ${compact ? "mb-1 text-xs" : "mb-1.5 text-sm"}`}>
        {field.label}
      </Label>
      {field.hint && !compact && <p id={hintId} className="-mt-1 mb-2 text-xs leading-relaxed text-gray-600">{field.hint}</p>}
      {input}
      {field.hint && compact && <span id={hintId} className="sr-only">{field.hint}</span>}
    </div>
  );
}
