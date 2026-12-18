import { usePage } from "@inertiajs/react";
import defaults from "../../content/site.json";

/**
 * Website copy for one section: the built-in text from
 * resources/content/site.json with whatever the admin changed on top
 * (shared as `content` by HandleInertiaRequests, see App\Support\SiteContent).
 */
export default function useContent(section) {
  const { content } = usePage().props;
  return { ...defaults[section], ...content?.[section] };
}

/** 03XX… and +92… both become the 92XXXXXXXXXX form wa.me expects. */
export const whatsappDigits = (number) => String(number ?? "").replace(/\D/g, "").replace(/^0+/, "92");
