"use client";

import { useEffect, useRef } from "react";

const ACCENT = "#67e8f9"; // cyan-300
const ACCENT_DEEP = "#22d3ee"; // cyan-400
const DARK = "#0a0f12";
const RAMP = ["#155e75", "#0e7490", "#0891b2", "#22d3ee", "#67e8f9"]; // cyan-800 → 300

function drawTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rounded: boolean,
) {
  const r = rounded ? size * 0.16 : 0;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, r);
  ctx.fillStyle = DARK;
  ctx.fill();
}

// Pixelated-gradient mark — the pixelation concept itself.
function drawMosaic(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  opts: { rounded?: boolean; framed?: boolean } = {},
) {
  const { rounded = true, framed = false } = opts;
  drawTile(ctx, x, y, size, rounded);

  const pad = size * 0.16;
  const inner = size - pad * 2;
  const N = 5;
  const cell = inner / N;
  const gap = cell * 0.08;

  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N; gx++) {
      const t = (gx + gy) / (2 * (N - 1)); // diagonal gradient
      ctx.fillStyle = RAMP[Math.round(t * (RAMP.length - 1))];
      ctx.fillRect(
        x + pad + gx * cell + gap / 2,
        y + pad + gy * cell + gap / 2,
        cell - gap,
        cell - gap,
      );
    }
  }

  if (framed) {
    const fInset = size * 0.1;
    ctx.lineWidth = Math.max(2, size * 0.04);
    ctx.strokeStyle = ACCENT;
    ctx.beginPath();
    ctx.roundRect(
      x + fInset,
      y + fInset,
      size - fInset * 2,
      size - fInset * 2,
      rounded ? size * 0.08 : 0,
    );
    ctx.stroke();
  }
}

// Literal "image" glyph: sun + mountain, drawn as pixel blocks inside a frame.
const SCENE = [
  "........",
  ".....oo.",
  ".....oo.",
  "........",
  "...#....",
  "..###...",
  ".#####..",
  "########",
];

function drawScene(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rounded: boolean,
) {
  drawTile(ctx, x, y, size, rounded);

  const inset = size * 0.08;
  ctx.lineWidth = Math.max(2, size * 0.03);
  ctx.strokeStyle = ACCENT;
  ctx.beginPath();
  ctx.roundRect(
    x + inset,
    y + inset,
    size - inset * 2,
    size - inset * 2,
    rounded ? size * 0.1 : 0,
  );
  ctx.stroke();

  const pad = size * 0.2;
  const area = size - pad * 2;
  const N = 8;
  const cell = area / N;
  for (let row = 0; row < N; row++) {
    for (let col = 0; col < N; col++) {
      const ch = SCENE[row][col];
      if (ch === ".") continue;
      ctx.fillStyle = ch === "o" ? ACCENT : ACCENT_DEEP; // sun lighter, mountain deeper
      ctx.fillRect(
        x + pad + col * cell,
        y + pad + row * cell,
        cell + 0.5,
        cell + 0.5,
      );
    }
  }
}

function drawLogo(canvas: HTMLCanvasElement, variant: string) {
  const S = 512;
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, S, S);
  if (variant === "mosaic") drawMosaic(ctx, 0, 0, S, { rounded: false });
  else if (variant === "framed")
    drawMosaic(ctx, 0, 0, S, { rounded: false, framed: true });
  else drawScene(ctx, 0, 0, S, true);
}

function drawOG(
  canvas: HTMLCanvasElement,
  variant: string,
  fonts: { pixel: string; body: string },
) {
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, W, H);

  // faint cyan-tinted grid
  ctx.strokeStyle = "rgba(103,232,249,0.05)";
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x <= W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  if (variant === "centered") {
    drawMosaic(ctx, W / 2 - 90, 70, 180, { rounded: true, framed: true });
    ctx.textAlign = "center";
    ctx.fillStyle = ACCENT;
    ctx.font = `64px ${fonts.pixel}`;
    ctx.fillText("PixelImage", W / 2, 400);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `40px ${fonts.body}`;
    ctx.fillText("Turn any image into pixel art", W / 2, 470);
  } else {
    ctx.textAlign = "left";
    ctx.fillStyle = ACCENT;
    ctx.font = `66px ${fonts.pixel}`;
    ctx.fillText("Pixel", 90, 290);
    ctx.fillText("Image", 90, 380);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `36px ${fonts.body}`;
    ctx.fillText("Turn any image into pixel art", 92, 450);
    drawScene(ctx, 800, H / 2 - 160, 320, true);
  }
}

const LOGOS = [
  { id: "logo-mosaic", label: "Mosaic", variant: "mosaic" },
  { id: "logo-framed", label: "Framed", variant: "framed" },
  { id: "logo-scene", label: "Scene", variant: "scene" },
];

const OGS = [
  { id: "og-centered", label: "Centered", variant: "centered" },
  { id: "og-split", label: "Split", variant: "split" },
];

const pixelFont = { fontFamily: "var(--font-press-start)" };

export default function Preview() {
  const canvases = useRef<Record<string, HTMLCanvasElement | null>>({});

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        await document.fonts.ready;
      } catch {
        /* ignore */
      }
      if (cancelled) return;

      const pixelEl = document.getElementById("probe-pixel");
      const bodyEl = document.getElementById("probe-body");
      const fonts = {
        pixel: pixelEl ? getComputedStyle(pixelEl).fontFamily : "monospace",
        body: bodyEl ? getComputedStyle(bodyEl).fontFamily : "monospace",
      };

      LOGOS.forEach((l) => {
        const c = canvases.current[l.id];
        if (c) drawLogo(c, l.variant);
      });
      OGS.forEach((o) => {
        const c = canvases.current[o.id];
        if (c) drawOG(c, o.variant, fonts);
      });
    };

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  const download = (id: string, filename: string) => {
    const c = canvases.current[id];
    if (!c) return;
    const a = document.createElement("a");
    a.download = filename;
    a.href = c.toDataURL("image/png");
    a.click();
  };

  return (
    <main className="relative min-h-screen bg-neutral-950 px-6 py-10 text-neutral-100">
      {/* cool cyan glow at the top */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-64"
        style={{
          background:
            "radial-gradient(40rem 18rem at 50% -4rem, rgba(103,232,249,0.10), transparent 70%)",
        }}
      />

      {/* hidden font probes */}
      <span
        id="probe-pixel"
        style={{
          fontFamily: "var(--font-press-start)",
          position: "absolute",
          visibility: "hidden",
        }}
      >
        P
      </span>
      <span
        id="probe-body"
        style={{
          fontFamily: "var(--font-vt323)",
          position: "absolute",
          visibility: "hidden",
        }}
      >
        P
      </span>

      <div className="relative mx-auto flex max-w-4xl flex-col gap-12">
        <header>
          <h1 className="text-xl text-cyan-300" style={pixelFont}>
            Asset Preview
          </h1>
          <p className="mt-3 text-lg text-neutral-400">
            Temporary page — pick a logo and an OG image, download, drop them in
            <span className="text-cyan-300"> /public</span> as{" "}
            <span className="text-cyan-300">icon.png</span> /{" "}
            <span className="text-cyan-300">og.png</span>, then delete this
            route.
          </p>
        </header>

        <section className="flex flex-col gap-5">
          <h2 className="text-sm text-cyan-300" style={pixelFont}>
            Logo / Icon — 512×512
          </h2>
          <div className="flex flex-wrap gap-6">
            {LOGOS.map((l) => (
              <div key={l.id} className="flex flex-col items-center gap-3">
                <div
                  className="border-2 border-neutral-800 p-3 transition hover:-translate-y-0.5 hover:border-cyan-300/50"
                  style={{
                    backgroundImage:
                      "linear-gradient(45deg,#1b2a30 25%,transparent 25%),linear-gradient(-45deg,#1b2a30 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#1b2a30 75%),linear-gradient(-45deg,transparent 75%,#1b2a30 75%)",
                    backgroundSize: "16px 16px",
                    backgroundPosition: "0 0,0 8px,8px -8px,-8px 0",
                  }}
                >
                  <canvas
                    ref={(el) => {
                      canvases.current[l.id] = el;
                    }}
                    style={{ width: 150, height: 150, display: "block" }}
                  />
                </div>
                <button
                  onClick={() => download(l.id, `pixelimage-${l.variant}.png`)}
                  className="border-2 border-cyan-300 bg-cyan-300 px-3 py-2 text-[10px] font-bold text-neutral-900 transition hover:bg-cyan-200 active:scale-95"
                  style={pixelFont}
                >
                  {l.label}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <h2 className="text-sm text-cyan-300" style={pixelFont}>
            OpenGraph — 1200×630
          </h2>
          <div className="flex flex-col gap-8">
            {OGS.map((o) => (
              <div key={o.id} className="flex flex-col gap-3">
                <canvas
                  ref={(el) => {
                    canvases.current[o.id] = el;
                  }}
                  className="w-full max-w-2xl border-2 border-neutral-800"
                  style={{ height: "auto" }}
                />
                <button
                  onClick={() =>
                    download(o.id, `pixelimage-og-${o.variant}.png`)
                  }
                  className="w-fit border-2 border-cyan-300 bg-cyan-300 px-3 py-2 text-[10px] font-bold text-neutral-900 transition hover:bg-cyan-200 active:scale-95"
                  style={pixelFont}
                >
                  Download {o.label}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
