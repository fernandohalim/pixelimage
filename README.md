<div align="center">
  <img src="public/icon.png" alt="PixelImage logo" width="120" />

  # PixelImage

  **Turn any image into pixel art — right in your browser.**

  [![Next.js](https://img.shields.io/badge/Next.js_16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
  [![React 19](https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
  [![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_v4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

  [Live Demo](https://pixelimage.vercel.app/) • [Report a Bug](https://github.com/your-handle/pixelimage/issues)
</div>

## What is PixelImage?

**PixelImage** turns any image into true pixel art. Drop in a picture, pick a grid resolution, and it's resampled block-by-block into crisp, blocky art you can export as a PNG, an SVG, or straight to your clipboard. Everything runs entirely in your browser — no accounts, no uploads, no servers — so it's instant and private.

## Features

* **True pixel art:** Your image is drawn to a canvas and sampled cell-by-cell, averaging the real colors into a clean grid — not just a blur filter.
* **Aspect-aware grid:** The grid follows your image's proportions, so wide and tall pictures aren't squished into a square. One slider sets the detail along the longest edge and rebuilds the art live as you drag.
* **Drag & drop or browse:** Drop a PNG / JPG / WEBP / GIF onto the panel, or click to pick one.
* **Palette & edge control:** Quantize the colors down to a handful of flat retro tones, and snap faint edges fully on/off for hard blocks.
* **Export anywhere:** Download a crisp PNG, a scalable SVG (one rect per cell), or copy the art straight to your clipboard — grid-line and background toggles carry through to every format.
* **Arcade UI:** A pixel-perfect interface built on Press Start 2P + VT323 type and chunky hard-shadow controls.
* **In-app changelog:** An About modal with the project's release history folded right in.
* **100% client-side:** No backend, no uploads, no tracking — just native browser canvas APIs.

## Tech Stack

* **Framework:** [Next.js 16](https://nextjs.org/) (App Router)
* **Library:** [React 19](https://react.dev/)
* **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
* **Language:** TypeScript
* **Rendering:** HTML Canvas 2D API (pixel sampling + PNG/SVG export)
* **Fonts:** Press Start 2P, VT323

## Getting Started

\`\`\`bash
# Clone the repository
git clone https://github.com/your-handle/pixelimage.git

# Jump into the directory
cd pixelimage

# Install the dependencies
npm install

# Start the local development server
npm run dev
\`\`\`

No environment variables or API keys needed — PixelImage is fully client-side. Open [http://localhost:3000](http://localhost:3000) and start pixelating your images.