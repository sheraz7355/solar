/**
 * Small builders for data/contentSchema.js.
 *
 * Field types: text (default), textarea, number, image, video, icon,
 * lines (one entry per line), list (repeatable rows with their own `fields`).
 */
export const text = (key, label, hint) => ({ key, label, hint });
export const area = (key, label, hint, rows = 3) => ({ key, label, hint, rows, type: "textarea" });
export const number = (key, label, hint) => ({ key, label, hint, type: "number" });
export const image = (key, label, hint) => ({ key, label, hint, type: "image" });
export const video = (key, label, hint) => ({ key, label, hint, type: "video" });
export const icon = (key = "icon", label = "Icon") => ({ key, label, type: "icon" });
export const lines = (key, label, hint, options = {}) => ({ key, label, hint, type: "lines", ...options });
export const list = (key, label, item, fields, hint) => ({ key, label, item, fields, hint, type: "list" });

/** Puts fields from another content section into a block. */
export const from = (section, ...fields) => fields.map((field) => ({ ...field, section }));

export const LINE_BREAK = "Press Enter to start a new line in the heading.";

/* ---- Blocks both websites have, so they look the same in both admins ---- */

export const heroPhoto = from("media", image("hero_image_url", "Background photo", "Wide photo behind the headline. Landscape, at least 1600 px wide."));

export const heroVideo = from(
  "media",
  video("hero_video_url", "Video", "MP4 or WebM, up to 30 MB. Short clips that work without sound are best."),
  image("hero_video_poster", "Video cover (optional)", "Shown while the video loads."),
);

const logoFields = [text("name", "Name"), image("logo", "Logo")];
export const bankLogos = from("media", list("bank_logos", "Bank logos", "bank", logoFields));

export const partnerLogosBlock = {
  id: "partners", label: "Partner logos", sub: "The moving strip of equipment brands.",
  fields: from("media", list("partner_logos", "Partner logos", "partner", logoFields)),
};

export const calculatorBlock = {
  id: "calculator", label: "Solar calculator", section: "calculator",
  sub: "Electricity rates, system prices and wording.", keywords: "rate tariff unit price cost kw bill savings payback",
  fields: [
    list("tariffs", "Electricity rates", "rate", [number("units", "Units per month"), number("rate", "Rs. per unit")],
      "Average all-in price per unit, taxes included, at each level of monthly use. Values in between are worked out automatically."),
    list("costs", "System prices", "price", [number("kw", "System size (kW)"), number("cost", "Price per kW (Rs.)")],
      "Installed price per kW at each system size. Values in between are worked out automatically."),
    number("offsetPercent", "Bill reduction (%)", "How much of the bill solar removes."),
    number("peakSunHours", "Peak sun hours per day"),
    number("performancePercent", "System efficiency (%)", "After inverter, wiring, dust and heat losses."),
    number("lifetimeYears", "Years counted in lifetime savings"),
    text("whatsapp", "WhatsApp number", "Receives the quote requests. 03XX or 92XX format."),
    number("defaultBill", "Starting bill (Rs.)", "The amount shown when the page opens."),
    lines("presets", "Quick-pick bills (Rs.)", "One amount per line, up to four.", { numeric: true }),
    text("badge", "Label"),
    text("homeTitle", "Heading on the Home page"),
    text("title", "Heading on the other page"),
    area("intro", "Introduction"),
    text("tariffNote", "Rates described as", "Used in the small print: “Estimates based on …”."),
    list("sizes", "System size names", "name", [number("maxKw", "Up to (kW)"), text("label", "Name")]),
  ],
};

/** Things people may search for here that are edited on another admin screen. */
export const otherPlaces = [
  { label: "Projects", sub: "Project photos, details and locations", to: "/projects", keywords: "project photo gallery case study" },
  { label: "Store products", sub: "Products, prices and product photos", to: "/store", keywords: "product price panel inverter battery stock shop" },
  { label: "Brands & Categories", sub: "Store brands and categories", to: "/catalog", keywords: "brand category" },
  { label: "Store announcements", sub: "The banner on top of the store", to: "/settings", keywords: "announcement banner offer discount" },
  { label: "Store WhatsApp number", sub: "Used by product and client portal buttons", to: "/settings", keywords: "whatsapp phone call number contact store portal" },
  { label: "Default product images", sub: "Shown when a product has no photo", to: "/settings", keywords: "default image product fallback" },
  { label: "Certificates", sub: "Issue and look up certificates", to: "/certificates", keywords: "certificate warranty" },
  { label: "Media library", sub: "All uploaded photos, videos and PDFs", to: "/media", keywords: "media upload file photo video pdf image" },
];
