"use client";

import { useEffect, useRef } from "react";

type Node = { id: string; fx: number; fy: number; label?: string };
type Edge = { from: string; to: string; t0: number; t1: number };

// A small forward-chaining graph: facts propagate along edges, one hop at a time.
// Positions are fractions of the canvas, biased to the right of the hero.
const NODES: Node[] = [
  { id: "A", fx: 0.56, fy: 0.16, label: "A" },
  { id: "B", fx: 0.71, fy: 0.3, label: "B" },
  { id: "C", fx: 0.86, fy: 0.2, label: "C" },
  { id: "D", fx: 0.93, fy: 0.44, label: "D" },
  { id: "E", fx: 0.62, fy: 0.52, label: "E" },
  { id: "F", fx: 0.79, fy: 0.66, label: "F" },
  { id: "G", fx: 0.45, fy: 0.38 },
];

const EDGES: Edge[] = [
  { from: "A", to: "B", t0: 0.5, t1: 1.2 },
  { from: "B", to: "C", t0: 1.5, t1: 2.2 },
  { from: "B", to: "E", t0: 1.5, t1: 2.2 },
  { from: "C", to: "D", t0: 2.5, t1: 3.2 },
  { from: "E", to: "F", t0: 2.5, t1: 3.2 },
  { from: "A", to: "G", t0: 3.0, t1: 3.7 },
];

const CYCLE = 6.5; // seconds per loop
const LIT = 0.9; // how long a reached node stays lit

export default function DerivationField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let ink = "#17150f";
    let accent = "#e8491d";
    const readColors = () => {
      const s = getComputedStyle(document.documentElement);
      ink = s.getPropertyValue("--ink").trim() || ink;
      accent = s.getPropertyValue("--accent").trim() || accent;
    };
    readColors();

    let width = 0;
    let height = 0;
    let raf = 0;
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const pos = (n: Node) => ({ x: n.fx * width, y: n.fy * height });
    const nodeById = (id: string) => NODES.find((n) => n.id === id)!;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const fade =
        t < 0.4 ? t / 0.4 : t > CYCLE - 0.8 ? Math.max(0, (CYCLE - t) / 0.8) : 1;

      // edges
      for (const e of EDGES) {
        const a = pos(nodeById(e.from));
        const b = pos(nodeById(e.to));
        ctx.globalAlpha = 0.35 * fade;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // travelling pulse + the lit segment it leaves behind
        if (t >= e.t0 && t <= e.t1 + 0.15) {
          const p = Math.min(1, Math.max(0, (t - e.t0) / (e.t1 - e.t0)));
          const ease = 1 - Math.pow(1 - p, 3);
          const px = a.x + (b.x - a.x) * ease;
          const py = a.y + (b.y - a.y) * ease;
          ctx.globalAlpha = 0.8 * fade;
          ctx.strokeStyle = accent;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // nodes
      for (const n of NODES) {
        const { x, y } = pos(n);
        const lit = EDGES.some(
          (e) => e.to === n.id && t >= e.t1 && t <= e.t1 + LIT
        );
        const given = n.id === "A";
        ctx.globalAlpha = (lit || given ? 0.85 : 0.45) * fade;
        ctx.strokeStyle = lit ? accent : ink;
        ctx.fillStyle = lit ? accent : ink;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, lit ? 7 : 5, 0, Math.PI * 2);
        ctx.stroke();
        if (lit || given) {
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (n.label) {
          ctx.globalAlpha = 0.5 * fade;
          ctx.fillStyle = ink;
          ctx.font = '9px ui-monospace, "IBM Plex Mono", monospace';
          ctx.fillText(n.label, x + 11, y + 3);
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      draw(((now - start) / 1000) % CYCLE);
      raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(frame);
    };
    const themeObserver = new MutationObserver(readColors);

    resize();
    if (reduce) draw(3.6); // a fully lit frame, no motion
    else raf = requestAnimationFrame(frame);

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      themeObserver.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none ${className}`} />;
}
