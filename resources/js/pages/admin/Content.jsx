import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Check, ExternalLink, Loader2, Save, Search, X } from "lucide-react";
import ContentBlock from "../../components/admin/ContentBlock";
import MediaPickerModal from "../../components/admin/MediaPickerModal";
import { contentPages } from "../../data/contentSchema";
import { searchContent } from "../../lib/contentSearch";
import { builtIn, loadContent, saveSection } from "../../lib/contentStore";
import { mediaPath } from "../../lib/mediaPath";

// Every field knows its section; fields this website has no text for are left out.
const pages = contentPages.map((page) => ({
  ...page,
  blocks: page.blocks.map((block) => ({
    ...block,
    fields: block.fields
      .map((field) => ({ ...field, section: field.section ?? block.section }))
      .filter((field) => builtIn[field.section] && field.key in builtIn[field.section]),
  })),
}));

const pagesWith = (blockId) => pages.filter((p) => p.blocks.some((b) => b.id === blockId));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Unsaved edits outlive a visit to another admin screen.
let keptDrafts = {};

/** Admin editor for the website, laid out page by page. */
export default function Content() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [saved, setSaved] = useState(null);
  const [failed, setFailed] = useState(false);
  const [drafts, setDrafts] = useState(keptDrafts); // { [section]: changed values }
  const [versions, setVersions] = useState({}); // bumped to re-read a section's fields
  const [openBlocks, setOpenBlocks] = useState(() => new Set(params.get("block") ? [params.get("block")] : []));
  const [status, setStatus] = useState("idle"); // idle | saving | saved | error
  const [query, setQuery] = useState("");
  const [onPicked, setOnPicked] = useState(null);
  const searchRef = useRef(null);
  const targetRef = useRef(null); // id of the search result to bring into view

  const page = pages.find((p) => p.id === params.get("page")) ?? pages[0];
  const changedSections = Object.keys(drafts);
  const dirty = changedSections.length > 0;

  useEffect(() => {
    loadContent().then(setSaved).catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    keptDrafts = drafts;
  }, [drafts]);

  // Warn before a reload or closed tab throws away edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Bring a search result into view. Runs after every render because its page
  // and block may take more than one to appear.
  useEffect(() => {
    const el = targetRef.current && document.getElementById(targetRef.current);
    if (!el) return;
    targetRef.current = null;
    el.scrollIntoView({ block: "start" });
    el.querySelector("input, textarea, button")?.focus({ preventScroll: true });
    el.classList.add("content-found");
    setTimeout(() => el.classList.remove("content-found"), 2400);
  });

  if (failed) {
    return <p role="alert" className="py-16 text-center text-sm text-gray-700">The website content could not be loaded. Reload the page to try again.</p>;
  }
  if (!saved) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-600">
        <Loader2 className="mr-2 h-6 w-6 animate-spin" /> Loading...
      </div>
    );
  }

  const values = { ...saved, ...drafts };
  const results = query.trim() ? searchContent(pages, values, query) : null;
  const refresh = (sections) => setVersions((v) => ({ ...v, ...Object.fromEntries(sections.map((s) => [s, (v[s] ?? 0) + 1])) }));

  const write = (section, changes) => {
    setStatus("idle");
    setDrafts((current) => {
      const next = { ...(current[section] ?? saved[section]), ...changes };
      const rest = { ...current };
      delete rest[section];
      return same(next, saved[section]) ? rest : { ...rest, [section]: next };
    });
  };
  const change = (section, key, value) => {
    const changes = { [key]: value };
    // The built-in cover belongs to the built-in video only.
    if (key === "hero_video_url" && values.media.hero_video_poster === builtIn.media.hero_video_poster) changes.hero_video_poster = "";
    write(section, changes);
  };

  const changedIn = (block) => block.fields.some((f) => drafts[f.section] && !same(drafts[f.section][f.key], saved[f.section][f.key]));
  const customised = (block) => block.fields.some((f) => !same(values[f.section][f.key], builtIn[f.section][f.key]));
  const changedLabels = [...new Map(pages.flatMap((p) => p.blocks).map((b) => [b.id, b])).values()].filter(changedIn).map((b) => b.label);

  const restore = (block) => {
    const bySection = {};
    for (const f of block.fields) (bySection[f.section] ??= {})[f.key] = builtIn[f.section][f.key];
    Object.entries(bySection).forEach(([section, fields]) => write(section, fields));
    refresh(Object.keys(bySection));
  };

  const save = async () => {
    setStatus("saving");
    const stored = {};
    let error = false;
    for (const section of changedSections) {
      try {
        stored[section] = await saveSection(section, drafts[section]);
      } catch {
        error = true;
      }
    }
    // Show what was stored, e.g. without rows that were left blank.
    refresh(Object.keys(stored).filter((section) => !same(stored[section], drafts[section])));
    setSaved((current) => ({ ...current, ...stored }));
    setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([section]) => !(section in stored))));
    setStatus(error ? "error" : "saved");
  };
  const discard = () => {
    refresh(changedSections);
    setDrafts({});
    setStatus("idle");
  };

  const toggle = (id) =>
    setOpenBlocks((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const openPage = (id) => {
    setParams({ page: id });
    setOpenBlocks(new Set());
    setQuery("");
  };
  const openResult = (result) => {
    if (result.to) return navigate(result.to);
    setParams({ page: result.page.id, block: result.block.id });
    setOpenBlocks(new Set([result.block.id]));
    setQuery("");
    targetRef.current = result.field ? `field-${result.field.section}-${result.field.key}` : `block-${result.block.id}`;
  };

  return (
    <div className="mx-auto max-w-5xl pb-28">
      <div className="mb-5">
        <h1 className="text-2xl font-black text-dark-bg">Website Pages</h1>
        <p className="mt-0.5 max-w-2xl text-sm text-gray-600">
          Pick a page, or search for the words you want to change. Sections are listed in the order they appear on the website.
        </p>
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
        <input
          ref={searchRef}
          type="text"
          role="searchbox"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQuery("");
            if (e.key === "Enter" && results?.length) openResult(results[0]);
          }}
          placeholder="Search, e.g. phone number, video, bank logos, or words from the website"
          aria-label="Search the website content"
          className="w-full rounded-2xl border border-gray-300 bg-white py-3.5 pl-12 pr-12 text-base text-gray-900 outline-none placeholder:text-gray-500 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              searchRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {results ? (
        <div aria-live="polite">
          {results.length === 0 ? (
            <p className="rounded-2xl border border-gray-200 bg-white px-5 py-8 text-center text-sm text-gray-700">
              Nothing matches “{query}”. Try one word, such as “phone”, “team” or “price”.
            </p>
          ) : (
            <ul className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white">
              {results.map((result, i) => (
                <li key={i}>
                  <button type="button" onClick={() => openResult(result)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-emerald-50 focus-visible:bg-emerald-50">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-dark-bg">{result.title}</span>
                      <span className="block text-xs font-medium text-emerald-700">{result.place}</span>
                      {result.detail && <span className="mt-0.5 block truncate text-sm text-gray-600">{result.detail}</span>}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-500" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <>
          <nav aria-label="Website pages" className="-mx-4 mb-5 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <ul className="flex w-max gap-1.5 rounded-2xl border border-gray-200 bg-white p-1.5">
              {pages.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-current={p.id === page.id ? "page" : undefined}
                    onClick={() => openPage(p.id)}
                    className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                      p.id === page.id ? "bg-emerald-600 text-white" : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-dark-bg">{page.id === "everywhere" ? "Shown on every page" : `${page.label} page`}</h2>
            <a href={page.path} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline">
              View on website <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="space-y-3">
            {page.blocks.map((block, i) => (
              <ContentBlock
                key={`${page.id}-${block.id}`}
                block={block}
                number={i + 1}
                open={openBlocks.has(block.id)}
                onToggle={() => toggle(block.id)}
                values={values}
                versions={versions}
                changed={changedIn(block)}
                customised={customised(block)}
                onChange={change}
                onPick={(callback) => setOnPicked(() => callback)}
                onRestore={() => restore(block)}
                alsoOn={block.id === "contact-details" || page.id === "everywhere" ? [] : pagesWith(block.id).filter((p) => p.id !== page.id).map((p) => p.label)}
              />
            ))}
          </div>
          {page.note && <p className="mt-4 text-sm text-gray-600">{page.note}</p>}
        </>
      )}

      {/* Save bar: one button for everything changed, on any page */}
      {(dirty || status === "saved" || status === "error") && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white px-4 py-3 shadow-[0_-6px_20px_rgba(0,0,0,0.07)] lg:left-64">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <p role="status" className="min-w-0 flex-1 text-sm text-gray-700">
              {status === "error" ? (
                <span className="font-bold text-red-700">Some changes were not saved. Check your connection and press Save again.</span>
              ) : dirty ? (
                <>
                  <span className="font-bold text-gray-900">Not saved yet:</span> {changedLabels.slice(0, 3).join(", ")}
                  {changedLabels.length > 3 && ` and ${changedLabels.length - 3} more`}
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                  <Check className="h-4 w-4" /> Saved. The website is updated.
                </span>
              )}
            </p>
            {dirty && (
              <div className="flex items-center gap-2">
                <button type="button" onClick={discard} disabled={status === "saving"} className="rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-100">
                  Discard
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={status === "saving"}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {status === "saving" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={Boolean(onPicked)}
        onClose={() => setOnPicked(null)}
        onSelect={(file) => {
          onPicked?.({ ...file, url: mediaPath(file.url) });
          setOnPicked(null);
        }}
      />
    </div>
  );
}
