import { useState } from "react";
import { Film, Image as ImageIcon, Landmark, Plus, RotateCcw, Trash2, Upload, Handshake } from "lucide-react";
import MediaPickerModal from "./MediaPickerModal";
import {
  DEFAULT_BANK_LOGOS,
  DEFAULT_HERO_IMAGE,
  DEFAULT_HERO_VIDEO,
  DEFAULT_HERO_VIDEO_POSTER,
  DEFAULT_PARTNER_LOGOS,
} from "../../data/siteMedia";

const inputClass =
  "flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-gray-200 text-[13px] text-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none";
const changeButtonClass =
  "flex items-center gap-1.5 border border-gray-200 bg-white px-3.5 py-2.5 rounded-xl text-[13px] font-bold text-gray-600 hover:border-emerald-500 hover:text-emerald-700 transition-colors shrink-0";
const removeButtonClass =
  "w-10 h-10 rounded-xl bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 transition-colors shrink-0";

/** Uploaded files are stored by path, so they keep working if the domain changes. */
export function mediaPath(url) {
  try {
    const { pathname } = new URL(url, window.location.origin);
    return pathname.startsWith("/storage/") ? pathname : url;
  } catch {
    return url;
  }
}

function parseLogos(json) {
  try {
    const rows = JSON.parse(json || "");
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

function Card({ id, icon: Icon, title, subtitle, innerRef, children }) {
  return (
    <div ref={innerRef} id={id} className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 scroll-mt-6">
      <div className="flex items-start gap-3 mb-5">
        <span className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
          <Icon className="w-4.5 h-4.5 text-emerald-600" />
        </span>
        <div>
          <h2 className="font-black text-[15px] text-dark-bg">{title}</h2>
          <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function FileField({ label, hint, value, placeholder, onChange, onPick }) {
  return (
    <div>
      <p className="text-sm font-bold text-gray-800">{label}</p>
      <p className="text-[11px] text-gray-400 mt-0.5 mb-1.5">{hint}</p>
      <div className="flex items-center gap-2">
        <input
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={label}
          className={inputClass}
        />
        <button type="button" onClick={onPick} className={changeButtonClass}>
          <Upload className="w-4 h-4" /> Change
        </button>
        <button
          type="button"
          onClick={() => onChange("")}
          title="Use the built-in default"
          aria-label={`Reset ${label} to the built-in default`}
          className={removeButtonClass}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function LogoList({ icon: Icon, title, hint, value, defaults, onChange, onPick }) {
  const stored = parseLogos(value);
  const usingDefaults = !stored || stored.length === 0;
  const rows = usingDefaults ? defaults : stored;
  const write = (next) => onChange(JSON.stringify(next));
  const update = (i, patch) => write(rows.map((row, n) => (n === i ? { ...row, ...patch } : row)));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-gray-500" />
          </span>
          <div>
            <p className="text-sm font-bold text-gray-800">{title}</p>
            <p className="text-[11px] text-gray-400">
              {hint} {usingDefaults ? "Showing the built-in logos." : `${rows.length} logo${rows.length === 1 ? "" : "s"}.`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!usingDefaults && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-bold text-gray-500 hover:bg-gray-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset to built-in
            </button>
          )}
          <button
            type="button"
            onClick={() => onPick((file) => write([...rows, { name: file.name?.replace(/\.[^.]+$/, "") ?? "", logo: mediaPath(file.url) }]))}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-[12px] font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add logo
          </button>
        </div>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {rows.map((row, i) => (
          <li key={`${row.logo}-${i}`} className="flex items-center gap-2 rounded-xl border border-gray-100 p-2">
            <button
              type="button"
              onClick={() => onPick((file) => update(i, { logo: mediaPath(file.url) }))}
              title="Change this logo"
              aria-label={`Change the ${row.name || "logo"} image`}
              className="w-16 h-12 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 hover:border-emerald-500 transition-colors"
            >
              <img src={row.logo} alt="" className="max-h-9 max-w-[52px] object-contain" />
            </button>
            <input
              value={row.name ?? ""}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder="Name"
              aria-label="Logo name"
              className="flex-1 min-w-0 px-2.5 py-2 rounded-lg border border-gray-200 text-[13px] text-gray-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
            />
            <button
              type="button"
              onClick={() => write(rows.filter((_, n) => n !== i))}
              title="Remove this logo"
              aria-label={`Remove ${row.name || "logo"}`}
              className="w-9 h-9 rounded-lg bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Admin settings for the media shown on the public site: the home hero image
 * and video, and the bank / partner logo lists. Values live in `settings`
 * (saved by the parent's Save button); empty means "use the built-in file".
 */
export default function SiteMediaSettings({ settings, set, registerRef }) {
  // The picker calls back into whichever field or logo row opened it.
  const [onPicked, setOnPicked] = useState(null);
  const pick = (callback) => setOnPicked(() => callback);
  const pickInto = (key) => pick((file) => set(key, mediaPath(file.url)));

  return (
    <>
      <Card
        id="home-media"
        innerRef={registerRef?.("home-media")}
        icon={Film}
        title="Home Page Image & Video"
        subtitle="The large background image and the video at the top of the home page."
      >
        <div className="grid gap-5 sm:grid-cols-[220px_1fr] sm:items-start">
          <div className="space-y-3">
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
              <img
                src={settings.hero_image_url || DEFAULT_HERO_IMAGE}
                alt="Current home page image"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-gray-200 bg-black">
              <video
                key={settings.hero_video_url || "default"}
                src={settings.hero_video_url || DEFAULT_HERO_VIDEO}
                poster={settings.hero_video_poster || (settings.hero_video_url ? undefined : DEFAULT_HERO_VIDEO_POSTER)}
                className="h-full w-full object-cover"
                controls
                muted
                playsInline
                preload="metadata"
              />
            </div>
          </div>
          <div className="space-y-4 min-w-0">
            <FileField
              label="Hero image"
              hint="Wide photo behind the home page headline. Landscape, at least 1600 px wide."
              placeholder="Built-in image — click Change to upload or pick one"
              value={settings.hero_image_url}
              onChange={(v) => set("hero_image_url", v)}
              onPick={() => pickInto("hero_image_url")}
            />
            <FileField
              label="Video"
              hint="MP4 or WebM, up to 30 MB. Short clips that work without sound are best."
              placeholder="Built-in video — click Change to upload or pick one"
              value={settings.hero_video_url}
              onChange={(v) => set("hero_video_url", v)}
              onPick={() => pickInto("hero_video_url")}
            />
            <FileField
              label="Video cover image (optional)"
              hint="Shown while the video loads."
              placeholder="No cover image set"
              value={settings.hero_video_poster}
              onChange={(v) => set("hero_video_poster", v)}
              onPick={() => pickInto("hero_video_poster")}
            />
            <p className="text-[11px] text-gray-400">
              Press <span className="font-bold text-gray-500">Save Settings</span> to publish the change.
            </p>
          </div>
        </div>
      </Card>

      <Card
        id="logos"
        innerRef={registerRef?.("logos")}
        icon={ImageIcon}
        title="Logos"
        subtitle="Bank and partner logos shown on the public pages. Add, rename, replace or remove them."
      >
        <div className="space-y-8">
          <LogoList
            icon={Landmark}
            title="Bank logos"
            hint="Shown in the financing section."
            value={settings.bank_logos}
            defaults={DEFAULT_BANK_LOGOS}
            onChange={(v) => set("bank_logos", v)}
            onPick={pick}
          />
          <LogoList
            icon={Handshake}
            title="Partner logos"
            hint="Shown in the scrolling partners strip."
            value={settings.partner_logos}
            defaults={DEFAULT_PARTNER_LOGOS}
            onChange={(v) => set("partner_logos", v)}
            onPick={pick}
          />
        </div>
      </Card>

      <MediaPickerModal
        isOpen={Boolean(onPicked)}
        onClose={() => setOnPicked(null)}
        onSelect={(file) => {
          onPicked?.(file);
          setOnPicked(null);
        }}
      />
    </>
  );
}
