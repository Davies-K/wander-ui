"use client";

import { useEffect, useRef } from "react";

/** Lightweight canvas rain / snow used with the free map engine. */
export default function Precip({ kind }: { kind: "rain" | "snow" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    const n = kind === "snow" ? 140 : 220;
    const parts = Array.from({ length: n }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: kind === "snow" ? 1 + Math.random() * 2.2 : 10 + Math.random() * 14,
      v: kind === "snow" ? 0.0006 + Math.random() * 0.0012 : 0.012 + Math.random() * 0.01,
      w: Math.random() * Math.PI * 2,
    }));
    const tick = () => {
      const W = c.width, H = c.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.strokeStyle = "rgba(235,242,255,0.5)";
      ctx.lineWidth = 1.3 * dpr;
      for (const p of parts) {
        p.y += p.v;
        if (kind === "snow") {
          p.w += 0.01;
          p.x += Math.sin(p.w) * 0.0004;
        } else p.x += 0.0015;
        if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
        if (p.x > 1.05) p.x = -0.05;
        const x = p.x * W, y = p.y * H;
        if (kind === "snow") {
          ctx.beginPath();
          ctx.arc(x, y, p.s * dpr, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 2 * dpr, y + p.s * dpr);
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) tick();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [kind]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 z-[1] h-full w-full" />;
}
