"use client";
import { useEffect, useRef } from "react";

// Original ASCII field: a living "attention curve" drawn in characters, with drop-off dips and a cursor-driven glow.
// Palette matches the app theme: muted blue, soft green and pale slate. Purely decorative; the numbers in the app come from the scorer.
const RAMP = " .,:;i1tfLCG08@";
const SHADES = [[48, 60, 76], [78, 100, 130], [110, 168, 254], [215, 222, 232]] as const;

export default function AsciiHero({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = cv.current!, ctx = canvas.getContext("2d")!, box = wrap.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cw = 9, ch = 15; let cols = 0, rows = 0, raf = 0, mx = -1, t0 = performance.now();
    const fit = () => {
      const r = box.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = r.width * d; canvas.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      cols = Math.ceil(r.width / cw); rows = Math.ceil(r.height / ch); draw(0);
    };
    const curve = (x: number, t: number) => { // normalised height of the curve at column x
      const u = x / Math.max(1, cols);
      let h = 0.58 + 0.12 * Math.sin(u * 9 + t * 0.7) + 0.07 * Math.sin(u * 23 - t * 1.1) + 0.04 * Math.sin(u * 51 + t * 0.4);
      for (const c of [0.22, 0.51, 0.78]) { const p = (c + 0.04 * Math.sin(t * 0.3 + c * 9)) - u; h -= 0.26 * Math.exp(-(p * p) / 0.0016); } // drop-off dips
      return h;
    };
    const draw = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `500 ${ch - 3}px "Geist Mono", ui-monospace, Consolas, monospace`; ctx.textBaseline = "top";
      for (let x = 0; x < cols; x++) {
        const top = (1 - curve(x, t)) * rows * 0.92 + rows * 0.04;
        for (let y = 0; y < rows; y++) {
          const d = y - top; let v: number;
          if (d < 0) v = Math.max(0, 0.16 - 0.04 * -d) * (0.5 + 0.5 * Math.sin(x * 12.9898 + y * 78.233 + t * 2)); // faint sparkle above
          else v = Math.exp(-d / (rows * 0.3)) * (d < 1.2 ? 1.15 : 1);
          const g = mx >= 0 ? Math.exp(-(((x - mx) / 14) ** 2)) * 0.45 : 0; v = Math.min(1, v + g * (d >= 0 ? 1 : 0.4));
          const i = Math.floor(v * (RAMP.length - 1)); if (!i) continue;
          const lvl = d >= 0 && d < 1.2 ? 3 : v > 0.62 ? 2 : v > 0.25 ? 1 : 0, c = SHADES[lvl];
          const peak = d >= 0 && d < 1.2 && x % 37 === 0; // occasional positive marker
          ctx.fillStyle = peak ? "rgb(95,191,154)" : `rgb(${c[0]},${c[1]},${c[2]})`;
          ctx.fillText(RAMP[i], x * cw, y * ch);
        }
      }
    };
    const loop = (now: number) => { draw((now - t0) / 1000); raf = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(fit); ro.observe(box); fit();
    if (!still) raf = requestAnimationFrame(loop);
    const move = (e: PointerEvent) => { mx = (e.clientX - box.getBoundingClientRect().left) / cw; if (still) draw(0); };
    const leave = () => { mx = -1; };
    box.addEventListener("pointermove", move); box.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); box.removeEventListener("pointermove", move); box.removeEventListener("pointerleave", leave); };
  }, []);
  return <div className="hero" ref={wrap}><canvas ref={cv} aria-hidden /><div className="copy">{children}</div></div>;
}
