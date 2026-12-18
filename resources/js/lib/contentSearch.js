import { otherPlaces } from "./contentFields";

const flatten = (value) => {
  if (value == null) return [];
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (typeof value === "object") return Object.values(value).flatMap(flatten);
  return [String(value)];
};

const isFile = (text) => /^(\/|https?:)/.test(text);

/** The part of `text` around the first matching word. */
function snippet(text, words) {
  const clean = text.replace(/\s+/g, " ");
  const at = Math.max(0, Math.min(...words.map((w) => clean.toLowerCase().indexOf(w)).filter((i) => i >= 0)));
  const start = at > 40 ? clean.indexOf(" ", at - 30) + 1 : 0;
  return `${start ? "… " : ""}${clean.slice(start, start + 110)}${clean.length > start + 110 ? " …" : ""}`;
}

/**
 * Finds fields by their name, their block or page, or the text now on the
 * website. Field names rank above text matches; shared blocks appear once.
 */
export function searchContent(pages, values, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  // Words match from their beginning: "rate" finds "Rates", not "accelerate".
  const starts = words.map((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "iu"));
  const has = (text) => starts.every((re) => re.test(text));
  const results = [];
  const seen = new Set();

  for (const page of pages) {
    for (const block of page.blocks) {
      if (seen.has(block.id)) continue;
      seen.add(block.id);
      const place = `${page.label} › ${block.label}`;
      const blockText = `${block.label} ${block.sub} ${block.keywords ?? ""}`;
      if (has(`${page.label} ${blockText}`)) {
        results.push({ rank: has(block.label) ? 0 : 2, page, block, title: block.label, place: page.label, detail: block.sub });
      }
      for (const field of block.fields) {
        const inName = has(field.label);
        const named = inName || (has(`${page.label} ${blockText} ${field.label}`) && starts.some((re) => re.test(field.label)));
        const shown = flatten(values[field.section][field.key]).filter((t) => !isFile(t));
        const hit = shown.find(has);
        if (named || hit) {
          results.push({ rank: inName ? 1 : named ? 2 : 3, page, block, field, title: field.label, place, detail: hit || field.type !== "list" ? snippet(hit ?? shown[0] ?? "", words) : `${values[field.section][field.key].length} in the list` });
        }
      }
    }
  }
  for (const other of otherPlaces) {
    if (has(`${other.label} ${other.sub} ${other.keywords}`)) {
      results.push({ rank: has(other.label) ? 0 : 2, to: other.to, title: other.label, place: "Another admin screen", detail: other.sub });
    }
  }
  return results.sort((a, b) => a.rank - b.rank).slice(0, 14);
}
