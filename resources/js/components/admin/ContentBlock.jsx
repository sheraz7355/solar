import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown, RotateCcw } from "lucide-react";
import ContentField from "./ContentField";

/** One foldable part of a page in Admin > Website Pages. */
export default function ContentBlock({ block, number, open, onToggle, values, versions, changed, customised, onChange, onPick, onRestore, alsoOn }) {
  const picture = block.fields
    .filter((f) => f.type === "image")
    .map((f) => values[f.section][f.key])
    .find(Boolean);

  return (
    <section id={`block-${block.id}`} className="scroll-mt-20 rounded-2xl border border-gray-200 bg-white">
      <h3>
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left hover:bg-gray-50 sm:px-5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-700">{number}</span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-base font-bold text-dark-bg">{block.label}</span>
              {changed && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Not saved</span>}
            </span>
            <span className="block text-sm text-gray-600">{block.sub}</span>
          </span>
          {picture && <img src={picture} alt="" loading="lazy" className="hidden h-11 w-16 shrink-0 rounded-lg border border-gray-200 object-cover sm:block" />}
          <ChevronDown className={`h-5 w-5 shrink-0 text-gray-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>

      {open && (
        <div className="border-t border-gray-200 px-4 pb-5 pt-5 sm:px-5">
          {alsoOn.length > 0 && (
            <p className="mb-5 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
              Also shown on {alsoOn.join(", ")}. Changes here appear there too.
            </p>
          )}
          <div className="max-w-3xl space-y-6">
            {block.fields.map((field) => (
              <div key={`${field.section}.${field.key}.${versions[field.section] ?? 0}`} id={`field-${field.section}-${field.key}`} className="scroll-mt-24 rounded-lg">
                <ContentField
                  field={field}
                  value={values[field.section][field.key]}
                  onChange={(value) => onChange(field.section, field.key, value)}
                  onPick={onPick}
                />
              </div>
            ))}
          </div>
          {(block.link || customised) && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gray-200 pt-4">
              {block.link && (
                <Link to={block.link.to} className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline">
                  {block.link.label} <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
              {customised && (
                <button type="button" onClick={onRestore} className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-600 hover:text-red-600">
                  <RotateCcw className="h-4 w-4" /> Put back the original
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
