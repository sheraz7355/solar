import { bankLogos, calculatorBlock, heroPhoto, heroVideo, partnerLogosBlock } from "../lib/contentFields";

/**
 * Admin > Website Pages. Each tab is a page of the website and its blocks are
 * listed in the order visitors see them. A block used on several pages is the
 * same object in each, so editing it once changes it everywhere.
 *
 * The calculator's text is in resources/content/site.json; the hero and logo
 * media are kept in settings (see lib/useSiteMedia.js).
 */
const note = "The other sections of this page cannot be edited here yet.";

export const contentPages = [
  {
    id: "home", label: "Home", path: "/", note,
    blocks: [
      { id: "hero", label: "Top banner", sub: "Background photo.", keywords: "hero image", fields: heroPhoto },
      { id: "hero-cards", label: "Cards under the banner", sub: "Video and its cover.", keywords: "hero video", fields: heroVideo },
      { id: "project-photos", label: "Projects with photos", sub: "The project cards. The projects are under Projects in the menu.",
        link: { to: "/projects", label: "Edit the projects" }, fields: [] },
      calculatorBlock,
    ],
  },
  {
    id: "solutions", label: "Solutions", path: "/solutions", note,
    blocks: [
      { id: "financing", label: "Financing & bank logos", sub: "Partner banks.", fields: bankLogos },
      partnerLogosBlock,
      calculatorBlock,
    ],
  },
];
