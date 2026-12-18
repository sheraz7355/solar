import { usePage } from "@inertiajs/react";
import {
  DEFAULT_BANK_LOGOS,
  DEFAULT_HERO_IMAGE,
  DEFAULT_HERO_VIDEO,
  DEFAULT_HERO_VIDEO_POSTER,
  DEFAULT_PARTNER_LOGOS,
} from "../data/siteMedia";

/**
 * Media the admin can replace in Website Pages, with the built-in files as
 * fallbacks. `site` is shared by HandleInertiaRequests (App\Support\SiteMedia).
 */
export default function useSiteMedia() {
  const { site } = usePage().props;

  return {
    heroImage: site?.heroImage || DEFAULT_HERO_IMAGE,
    heroVideo: site?.heroVideo || DEFAULT_HERO_VIDEO,
    // A custom video without its own cover shows no cover, not the old one.
    heroVideoPoster:
      site?.heroVideoPoster || (site?.heroVideo ? undefined : DEFAULT_HERO_VIDEO_POSTER),
    bankLogos: site?.bankLogos?.length ? site.bankLogos : DEFAULT_BANK_LOGOS,
    partnerLogos: site?.partnerLogos?.length ? site.partnerLogos : DEFAULT_PARTNER_LOGOS,
  };
}
