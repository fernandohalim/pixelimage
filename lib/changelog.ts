export type ReleaseBadge = "launch" | "feature" | "patch";

export type Release = {
  version: string;
  date: string;
  title: string;
  badge: ReleaseBadge;
  features: string[];
};

export const releases: Release[] = [
  {
    version: "1.0",
    date: "June 2026",
    title: "PixelImage is live",
    badge: "launch",
    features: [
      "Drop in any image — or click to browse — and watch it rebuilt as true pixel art, sampled block-by-block onto a grid",
      "The grid follows your image's aspect ratio, so wide and tall pictures keep their proportions instead of being squished into a square",
      "Dial the detail from a chunky low-res grid up to a fine one with a single slider — it updates live as you drag",
      "Quantize the palette, snap edges crisp, toggle grid lines and a solid backdrop, then export to PNG or SVG or copy straight to your clipboard",
      "Runs entirely in your browser — no uploads, no servers, your image never leaves your device",
    ],
  },
];