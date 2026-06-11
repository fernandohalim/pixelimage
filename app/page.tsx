"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { AboutModal } from "@/components/AboutModal";
import { MosaicLogo } from "@/components/MosaicLogo";

function parseRgba(s: string): [number, number, number, number] {
  const m = s.match(/[\d.]+/g);
  if (!m || m.length < 4) return [0, 0, 0, 0];
  return [Number(m[0]), Number(m[1]), Number(m[2]), Number(m[3])];
}

const pixelFont = { fontFamily: "var(--font-press-start)" };

type Dims = { cols: number; rows: number };

const checkerboard = {
  backgroundImage:
    "linear-gradient(45deg,#1c1c1c 25%,transparent 25%),linear-gradient(-45deg,#1c1c1c 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#1c1c1c 75%),linear-gradient(-45deg,transparent 75%,#1c1c1c 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0,0 8px,8px -8px,-8px 0",
};

export default function Home() {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [size, setSize] = useState(48); // cells along the LONGEST edge
  const [raw, setRaw] = useState<number[][]>([]);
  const [dims, setDims] = useState<Dims>({ cols: 0, rows: 0 });
  const [aboutOpen, setAboutOpen] = useState(false);
  const [gridLines, setGridLines] = useState(false);
  const [solidBg, setSolidBg] = useState(false);
  const [crisp, setCrisp] = useState(false);
  const [colorLevels, setColorLevels] = useState(8);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgElRef = useRef<HTMLImageElement | null>(null);
  const [imgReady, setImgReady] = useState(0);

  function handleFile(file?: File | null) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImgSrc(reader.result as string);
      setFileName(file.name);
    };
    reader.readAsDataURL(file);
  }

  // Decode the uploaded image once, store the element, bump a ready counter.
  useEffect(() => {
    if (!imgSrc) {
      imgElRef.current = null;
      setRaw([]);
      setDims({ cols: 0, rows: 0 });
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      imgElRef.current = img;
      setImgReady((n) => n + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      imgElRef.current = null;
      setRaw([]);
      setDims({ cols: 0, rows: 0 });
    };
    img.src = imgSrc;
    return () => {
      cancelled = true;
    };
  }, [imgSrc]);

  // Re-sample whenever the image or the size changes (cheap, no re-decode).
  useEffect(() => {
    const img = imgElRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const id = requestAnimationFrame(() => {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const aspect = iw / ih;

      let cols: number;
      let rows: number;
      if (iw >= ih) {
        cols = size;
        rows = Math.max(1, Math.round(size / aspect));
      } else {
        rows = size;
        cols = Math.max(1, Math.round(size * aspect));
      }

      const K = Math.max(1, Math.round(512 / size)); // source samples per cell
      const Tw = cols * K;
      const Th = rows * K;

      const cen = document.createElement("canvas");
      cen.width = Tw;
      cen.height = Th;
      const ctx = cen.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.clearRect(0, 0, Tw, Th);
      ctx.drawImage(img, 0, 0, Tw, Th);
      const data = ctx.getImageData(0, 0, Tw, Th).data;

      const result: number[][] = [];
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          let r = 0,
            g = 0,
            b = 0,
            a = 0,
            count = 0;
          const x0 = gx * K;
          const x1 = (gx + 1) * K;
          const y0 = gy * K;
          const y1 = (gy + 1) * K;
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              const idx = (y * Tw + x) * 4;
              r += data[idx];
              g += data[idx + 1];
              b += data[idx + 2];
              a += data[idx + 3];
              count++;
            }
          }
          if (count > 0) {
            r /= count;
            g /= count;
            b /= count;
            a /= count;
          }
          result.push([
            Math.round(r),
            Math.round(g),
            Math.round(b),
            Math.round(a),
          ]);
        }
      }

      setDims({ cols, rows });
      setRaw(result);
    });

    return () => cancelAnimationFrame(id);
  }, [imgReady, size]);

  const pixels = useMemo<string[]>(() => {
    const step = colorLevels < 8 ? 255 / (colorLevels - 1) : 0;
    return raw.map(([r, g, b, a]) => {
      let alpha = a / 255;
      if (crisp) alpha = alpha >= 0.5 ? 1 : 0;
      let R = r,
        G = g,
        B = b;
      if (step) {
        R = Math.round(Math.round(r / step) * step);
        G = Math.round(Math.round(g / step) * step);
        B = Math.round(Math.round(b / step) * step);
      }
      return `rgba(${R}, ${G}, ${B}, ${alpha.toFixed(3)})`;
    });
  }, [raw, crisp, colorLevels]);

  function drawCanvas(): HTMLCanvasElement | null {
    if (pixels.length === 0) return null;
    const { cols, rows } = dims;
    if (!cols || !rows) return null;
    const scale = Math.max(1, Math.round(512 / Math.max(cols, rows)));
    const outW = cols * scale;
    const outH = rows * scale;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, outW, outH);
    if (solidBg) {
      ctx.fillStyle = "#171717";
      ctx.fillRect(0, 0, outW, outH);
    }
    for (let i = 0; i < pixels.length; i++) {
      const x = (i % cols) * scale;
      const y = Math.floor(i / cols) * scale;
      ctx.fillStyle = pixels[i];
      ctx.fillRect(x, y, scale, scale);
    }
    if (gridLines) {
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = Math.max(1, Math.round(scale * 0.06));
      ctx.beginPath();
      for (let i = 0; i <= cols; i++) {
        const p = i * scale;
        ctx.moveTo(p, 0);
        ctx.lineTo(p, outH);
      }
      for (let j = 0; j <= rows; j++) {
        const p = j * scale;
        ctx.moveTo(0, p);
        ctx.lineTo(outW, p);
      }
      ctx.stroke();
    }
    return canvas;
  }

  function downloadPng() {
    const canvas = drawCanvas();
    if (!canvas) return;
    const { cols, rows } = dims;
    const link = document.createElement("a");
    link.download = `pixelimage-${cols}x${rows}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function buildSvg(): string {
    const { cols, rows } = dims;
    const parts: string[] = [];
    if (solidBg)
      parts.push(`<rect width="${cols}" height="${rows}" fill="#171717"/>`);
    for (let i = 0; i < pixels.length; i++) {
      const [r, g, b, a] = parseRgba(pixels[i]);
      if (a <= 0) continue;
      const x = i % cols;
      const y = Math.floor(i / cols);
      parts.push(
        `<rect x="${x}" y="${y}" width="1" height="1" fill="rgb(${r},${g},${b})"${
          a < 1 ? ` fill-opacity="${a}"` : ""
        }/>`,
      );
    }
    if (gridLines) {
      const lines: string[] = [];
      for (let i = 0; i <= cols; i++)
        lines.push(`<line x1="${i}" y1="0" x2="${i}" y2="${rows}"/>`);
      for (let j = 0; j <= rows; j++)
        lines.push(`<line x1="0" y1="${j}" x2="${cols}" y2="${j}"/>`);
      parts.push(
        `<g stroke="rgb(255,255,255)" stroke-opacity="0.12" stroke-width="0.04">${lines.join(
          "",
        )}</g>`,
      );
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges">${parts.join(
      "",
    )}</svg>`;
  }

  function downloadSvg() {
    if (pixels.length === 0) return;
    const { cols, rows } = dims;
    const blob = new Blob([buildSvg()], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `pixelimage-${cols}x${rows}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copyPng() {
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write)
      return;
    const canvas = drawCanvas();
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, "image/png"),
      );
      if (!blob) return;
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard image not supported in this browser */
    }
  }

  const { cols, rows } = dims;
  const hasArt = pixels.length > 0 && cols > 0 && rows > 0;

  // Letterbox the (possibly non-square) grid inside a fixed 320 box.
  const MAXBOX = 320;
  let dispW = MAXBOX;
  let dispH = MAXBOX;
  if (cols && rows) {
    if (cols >= rows) {
      dispW = MAXBOX;
      dispH = Math.round((MAXBOX * rows) / cols);
    } else {
      dispH = MAXBOX;
      dispW = Math.round((MAXBOX * cols) / rows);
    }
  }

  return (
    <main className="relative min-h-dvh bg-neutral-950 text-neutral-100 flex flex-col">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <header className="relative z-10 flex items-center justify-between px-6 py-3 border-b border-neutral-800/50">
        <div className="flex items-center gap-2.5">
          <MosaicLogo className="h-6 w-6" />
          <span className="text-xs text-cyan-300" style={pixelFont}>
            PixelImage
          </span>
        </div>
        <button
          onClick={() => setAboutOpen(true)}
          aria-label="About"
          className="border-2 border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 transition hover:border-cyan-300/60 hover:text-cyan-300 active:scale-95"
          style={pixelFont}
        >
          ?
        </button>
      </header>

      <div className="relative z-10 flex flex-1 flex-col lg:flex-row items-center justify-center gap-6 lg:gap-20 px-6 py-6">
        {/* LEFT COLUMN */}
        <div className="flex w-full max-w-[320px] flex-col items-center lg:items-start gap-5">
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <h1 className="text-2xl text-cyan-300" style={pixelFont}>
              PixelImage
            </h1>
            <p className="mt-1 text-lg text-neutral-400">
              Turn any image into pixel art
            </p>
          </div>

          <div className="flex w-full flex-col gap-4">
            {/* hidden input kept OUTSIDE the dropzone to avoid click-bubbling */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed px-4 py-6 text-center transition ${
                dragging
                  ? "border-cyan-300 bg-cyan-300/10"
                  : "border-neutral-700 bg-neutral-900 hover:border-cyan-300/50"
              }`}
            >
              <span className="text-2xl">🖼️</span>
              <span className="text-base text-neutral-300">
                {fileName || "Drop an image or click to browse"}
              </span>
              <span className="text-xs text-neutral-500">
                PNG · JPG · WEBP · GIF
              </span>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-base text-neutral-400">
                Size: {size}
                {hasArt ? ` · grid ${cols} × ${rows}` : ""}
              </span>
              <input
                type="range"
                min={8}
                max={96}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="accent-cyan-300"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-base text-neutral-400">
                Colors: {colorLevels === 8 ? "Full" : `≤ ${colorLevels ** 3}`}
              </span>
              <input
                type="range"
                min={2}
                max={8}
                value={colorLevels}
                onChange={(e) => setColorLevels(Number(e.target.value))}
                className="accent-cyan-300"
              />
            </label>

            <div className="grid w-full grid-cols-2 gap-3">
              <button
                onClick={() => setGridLines((v) => !v)}
                aria-pressed={gridLines}
                className={`flex-1 border-2 px-3 py-2 text-[8px] transition active:scale-95 ${
                  gridLines
                    ? "border-cyan-300 bg-cyan-300/10 text-cyan-300"
                    : "border-neutral-700 bg-neutral-900 text-neutral-400 hover:border-cyan-300/40"
                }`}
                style={pixelFont}
              >
                Grid {gridLines ? "On" : "Off"}
              </button>
              <button
                onClick={() => setSolidBg((v) => !v)}
                aria-pressed={solidBg}
                className={`flex-1 border-2 px-3 py-2 text-[8px] transition active:scale-95 ${
                  solidBg
                    ? "border-cyan-300 bg-cyan-300/10 text-cyan-300"
                    : "border-neutral-700 bg-neutral-900 text-neutral-400 hover:border-cyan-300/40"
                }`}
                style={pixelFont}
              >
                BG {solidBg ? "Dark" : "Clear"}
              </button>
              <button
                onClick={() => setCrisp((v) => !v)}
                aria-pressed={crisp}
                className={`col-span-2 border-2 px-3 py-2 text-[8px] transition active:scale-95 ${
                  crisp
                    ? "border-cyan-300 bg-cyan-300/10 text-cyan-300"
                    : "border-neutral-700 bg-neutral-900 text-neutral-400 hover:border-cyan-300/40"
                }`}
                style={pixelFont}
              >
                Crisp {crisp ? "On" : "Off"}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col items-center gap-4">
          <div
            className="flex items-center justify-center border-2 border-neutral-800 shadow-[6px_6px_0_0_rgba(0,0,0,0.5)]"
            style={{
              width: 320,
              height: 320,
              backgroundColor: solidBg ? "#171717" : "#0e0e0e",
              ...(solidBg ? null : checkerboard),
            }}
          >
            {hasArt ? (
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${cols}, 1fr)`,
                  gridTemplateRows: `repeat(${rows}, 1fr)`,
                  width: dispW,
                  height: dispH,
                }}
              >
                {pixels.map((color, i) => (
                  <div
                    key={i}
                    style={{
                      backgroundColor: color,
                      ...(gridLines
                        ? {
                            borderTop: "1px solid rgba(255,255,255,0.12)",
                            borderLeft: "1px solid rgba(255,255,255,0.12)",
                          }
                        : undefined),
                    }}
                  />
                ))}
              </div>
            ) : (
              <span className="px-6 text-center text-sm text-neutral-600">
                Drop an image to see it pixelated
              </span>
            )}
          </div>

          <div className="flex w-full max-w-[320px] flex-col gap-2">
            <button
              onClick={downloadPng}
              disabled={!hasArt}
              className="w-full border-2 border-cyan-300 bg-cyan-300 px-5 py-2.5 text-xs font-bold text-neutral-900 shadow-[4px_4px_0_0_rgba(0,0,0,0.5)] transition hover:bg-cyan-200 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_0_rgba(0,0,0,0.5)] disabled:opacity-40 disabled:active:translate-x-0 disabled:active:translate-y-0"
              style={pixelFont}
            >
              Download PNG
            </button>
            <div className="flex gap-2">
              <button
                onClick={downloadSvg}
                disabled={!hasArt}
                className="flex-1 border-2 border-neutral-700 bg-neutral-900 px-4 py-2.5 text-[8px] text-neutral-300 transition hover:border-cyan-300/60 hover:text-cyan-300 active:scale-95 disabled:opacity-40"
                style={pixelFont}
              >
                SVG
              </button>
              <button
                onClick={copyPng}
                disabled={!hasArt}
                className="flex-1 border-2 border-neutral-700 bg-neutral-900 px-4 py-2.5 text-[8px] text-neutral-300 transition hover:border-cyan-300/60 hover:text-cyan-300 active:scale-95 disabled:opacity-40"
                style={pixelFont}
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
    </main>
  );
}
