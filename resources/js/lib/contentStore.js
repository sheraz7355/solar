import axios from "axios";
import defaults from "../../content/site.json";
import {
  DEFAULT_BANK_LOGOS, DEFAULT_HERO_IMAGE, DEFAULT_HERO_VIDEO, DEFAULT_HERO_VIDEO_POSTER, DEFAULT_PARTNER_LOGOS,
} from "../data/siteMedia";

/**
 * Loads and saves what Admin > Website Pages edits. Page text lives in
 * `/api/content`; the hero and logo media live in settings, and appear here as
 * one more section called "media".
 */
export const builtIn = {
  ...defaults,
  media: {
    hero_image_url: DEFAULT_HERO_IMAGE,
    hero_video_url: DEFAULT_HERO_VIDEO,
    hero_video_poster: DEFAULT_HERO_VIDEO_POSTER,
    bank_logos: DEFAULT_BANK_LOGOS,
    partner_logos: DEFAULT_PARTNER_LOGOS,
  },
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function readMedia(settings) {
  const media = {};
  for (const [key, fallback] of Object.entries(builtIn.media)) {
    let value = settings[key] || null;
    if (value && Array.isArray(fallback)) {
      try {
        const rows = JSON.parse(value);
        value = Array.isArray(rows) && rows.length ? rows : null;
      } catch {
        value = null;
      }
    }
    media[key] = value ?? fallback;
  }
  // A custom video does not borrow the built-in video's cover.
  if (!settings.hero_video_poster && settings.hero_video_url) media.hero_video_poster = "";
  return media;
}

/** Settings store "" for "use the built-in one". */
function writeMedia(values) {
  return Object.fromEntries(
    Object.entries(builtIn.media).map(([key, fallback]) => {
      let value = values[key];
      if (Array.isArray(fallback)) value = value.filter((row) => row.logo);
      if (same(value, fallback) || value.length === 0) return [key, ""];
      return [key, Array.isArray(value) ? JSON.stringify(value) : value];
    }),
  );
}

export async function loadContent() {
  const [content, settings] = await Promise.all([axios.get("/api/content"), axios.get("/api/settings")]);
  const values = Object.fromEntries(
    Object.entries(defaults).map(([section, fields]) => [section, { ...fields, ...content.data[section] }]),
  );
  return { ...values, media: readMedia(settings.data) };
}

/** Saves one section and returns it as stored (blank rows dropped). */
export async function saveSection(section, values) {
  if (section === "media") {
    const { data } = await axios.put("/api/settings", { settings: writeMedia(values) });
    return readMedia(data);
  }
  const { data } = await axios.put(`/api/content/${section}`, { values });
  return data;
}
