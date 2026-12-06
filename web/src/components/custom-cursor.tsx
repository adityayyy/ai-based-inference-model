"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a,button,[role='button'],[role='tab'],[role='radio'],label,select";
const TEXT_FIELDS = "input,textarea,select,[contenteditable='true']";
const GAP = 16;

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const kindRef = useRef<HTMLSpanElement>(null);
  const hLeftRef = useRef<HTMLDivElement>(null);
  const hRightRef = useRef<HTMLDivElement>(null);
  const vTopRef = useRef<HTMLDivElement>(null);
  const vBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    const coord = coordRef.current;
    const kind = kindRef.current;
    const hLeft = hLeftRef.current;
    const hRight = hRightRef.current;
    const vTop = vTopRef.current;
    const vBottom = vBottomRef.current;
    if (!dot || !ring || !label || !coord || !kind || !hLeft || !hRight || !vTop || !vBottom) {
      return;
    }

    document.documentElement.classList.add("has-custom-cursor");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = -100;
    let y = -100;
    let ringX = -100;
    let ringY = -100;
    let mode: "rest" | "link" | "field" = "rest";
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
    };

    const setMode = (next: typeof mode) => {
      if (next === mode) return;
      mode = next;
      ring.classList.toggle("cursor-ring--active", mode === "link");
      dot.classList.toggle("cursor-dot--active", mode === "link" || mode === "field");
      kind.textContent = mode === "link" ? "open" : mode === "field" ? "type" : "";
      kind.hidden = mode === "rest";
      coord.hidden = mode !== "rest";
    };

    const onOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(TEXT_FIELDS)) setMode("field");
      else if (target?.closest?.(INTERACTIVE)) setMode("link");
      else setMode("rest");
    };

    const onLeave = () => ring.classList.add("is-out");
    const onEnter = () => ring.classList.remove("is-out");

    // Reticle lines track exactly; the ring trails with easing for weight.
    const tick = () => {
      if (!reduce) {
        ringX += (x - ringX) * 0.16;
        ringY += (y - ringY) * 0.16;
      } else {
        ringX = x;
        ringY = y;
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      hLeft.style.width = `${Math.max(0, x - GAP)}px`;
      hLeft.style.top = `${y}px`;
      hRight.style.left = `${x + GAP}px`;
      hRight.style.width = `${Math.max(0, vw - x - GAP)}px`;
      hRight.style.top = `${y}px`;
      vTop.style.height = `${Math.max(0, y - GAP)}px`;
      vTop.style.left = `${x}px`;
      vBottom.style.top = `${y + GAP}px`;
      vBottom.style.height = `${Math.max(0, vh - y - GAP)}px`;
      vBottom.style.left = `${x}px`;
      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
      label.style.transform = `translate(${x + 14}px, ${y + 12}px)`;
      if (mode === "rest") coord.textContent = `${Math.round(x)} · ${Math.round(y)}`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("pointerenter", onEnter);
    raf = requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerenter", onEnter);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={hLeftRef} aria-hidden className="cursor-line cursor-line--h" />
      <div ref={hRightRef} aria-hidden className="cursor-line cursor-line--h" />
      <div ref={vTopRef} aria-hidden className="cursor-line cursor-line--v" />
      <div ref={vBottomRef} aria-hidden className="cursor-line cursor-line--v" />
      <div ref={ringRef} aria-hidden className="cursor-ring-wrap">
        <div className="cursor-ring" />
      </div>
      <div ref={dotRef} aria-hidden className="cursor-dot" />
      <div ref={labelRef} aria-hidden className="cursor-label">
        <span ref={coordRef}>0 · 0</span>
        <span ref={kindRef} hidden />
      </div>
    </>
  );
}
