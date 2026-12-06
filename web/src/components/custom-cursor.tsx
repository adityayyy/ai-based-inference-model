"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a,button,[role='button'],[role='tab'],[role='radio'],label,select";
const TEXT_FIELDS = "input,textarea,select,[contenteditable='true']";
const REST_SIZE = 30;

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    document.documentElement.classList.add("has-custom-cursor");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = -100;
    let y = -100;
    let ringX = -100;
    let ringY = -100;
    let ringW = REST_SIZE;
    let ringH = REST_SIZE;
    // the element the ring is currently magnetised to, if any
    let magnetEl: HTMLElement | null = null;
    let hidden = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
    };

    const onOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(TEXT_FIELDS)) {
        hidden = true;
        magnetEl = null;
      } else {
        hidden = false;
        magnetEl = (target?.closest?.(INTERACTIVE) as HTMLElement | null) ?? null;
      }
      ring.classList.toggle("is-active", !!magnetEl);
      dot.classList.toggle("is-hidden", hidden || !!magnetEl);
      ring.classList.toggle("is-hidden", hidden);
    };

    const onLeave = () => {
      ring.classList.add("is-out");
      dot.classList.add("is-out");
    };
    const onEnter = () => {
      ring.classList.remove("is-out");
      dot.classList.remove("is-out");
    };

    const tick = () => {
      // target: the magnetised element's centre and box, else the pointer
      let tx = x;
      let ty = y;
      let tw = REST_SIZE;
      let th = REST_SIZE;
      if (magnetEl) {
        const r = magnetEl.getBoundingClientRect();
        tx = r.left + r.width / 2;
        ty = r.top + r.height / 2;
        tw = r.width + 14;
        th = Math.max(r.height + 8, 28);
      }
      const ease = reduce ? 1 : 0.18;
      ringX += (tx - ringX) * ease;
      ringY += (ty - ringY) * ease;
      ringW += (tw - ringW) * ease;
      ringH += (th - ringH) * ease;

      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
      ring.style.width = `${ringW}px`;
      ring.style.height = `${ringH}px`;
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
      <div ref={ringRef} aria-hidden className="cursor-ring" />
      <div ref={dotRef} aria-hidden className="cursor-dot" />
    </>
  );
}
