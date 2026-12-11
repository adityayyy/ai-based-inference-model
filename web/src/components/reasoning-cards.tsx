"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { RULES, TARGET, backwardCards, forwardCards, FACTS } from "@/lib/inference";

const EASE = [0.16, 1, 0.3, 1] as const;
const COLORS = ["#c6f24e", "#ff4f8b", "#6f5bff", "#e05cff"];

const C = {
  text: "#ededE6",
  muted: "#9a9a92",
  dim: "#6b6b64",
  line: "rgba(237,237,230,0.16)",
};

export function ReasoningCards({
  mode,
  onModeChange,
}: {
  mode: "forward" | "backward";
  onModeChange: (m: "forward" | "backward") => void;
}) {
  const reduce = useReducedMotion();
  const cards = useMemo(
    () => (mode === "forward" ? forwardCards() : backwardCards()),
    [mode]
  );
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const activeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!playing) return;
    if (step >= cards.length - 1) {
      const id = setTimeout(() => setPlaying(false), 1000);
      return () => clearTimeout(id);
    }
    const id = setTimeout(
      () => setStep((s) => Math.min(s + 1, cards.length - 1)),
      reduce ? 0 : 1400
    );
    return () => clearTimeout(id);
  }, [playing, step, cards.length, reduce]);

  // Switching direction restarts the demo.
  useEffect(() => {
    setStep(0);
    setStarted(false);
    setPlaying(false);
  }, [mode]);

  // Keep the active card in view as the strip moves.
  useEffect(() => {
    if (!started) return;
    activeRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      inline: "nearest",
      block: "nearest",
    });
  }, [step, started, reduce]);

  // Facts (and, backward, goals proven) lit up so far.
  const known = useMemo(() => {
    const set = new Set<string>(FACTS);
    cards.slice(0, step + 1).forEach((c) => {
      if (mode === "forward" && c.tone === "rule") set.add(c.title);
      if (mode === "backward" && (c.tone === "fact" || c.tone === "proven")) set.add(c.title);
    });
    return Array.from(set);
  }, [cards, step, mode]);

  const run = () => {
    setStarted(true);
    setStep(0);
    setPlaying(true);
  };

  const toggle = () => {
    if (!started) {
      run();
      return;
    }
    setPlaying((p) => !p);
  };

  const progress = started ? ((step + 1) / cards.length) * 100 : 0;

  return (
    <div className="bg-[#111110] border border-white/10 rounded-[26px] overflow-hidden">
      {/* head */}
      <div
        className="flex items-center justify-between gap-3 px-4 md:px-6 py-3.5 border-b"
        style={{ borderColor: C.line }}
      >
        <div className="flex items-center gap-1.5">
          {(["forward", "backward"] as const).map((m) => (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              className="px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
              style={{
                background: mode === m ? C.text : "transparent",
                color: mode === m ? "#0d0d0b" : C.muted,
                border: `1px solid ${mode === m ? C.text : C.line}`,
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <button
          onClick={run}
          className="px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] transition-transform active:translate-y-px"
          style={{ background: "#c6f24e", color: "#0d0d0b" }}
        >
          {started ? "replay" : "run"}
        </button>
      </div>

      <div className="grid md:grid-cols-[260px_minmax(0,1fr)]">
        {/* sidebar */}
        <aside
          className="p-4 md:p-5 border-b md:border-b-0 md:border-r"
          style={{ borderColor: C.line }}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: C.dim }}>
            Known
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5 min-h-[48px] content-start">
            <AnimatePresence initial={false}>
              {known.map((f) => (
                <motion.span
                  key={f}
                  layout
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="inline-flex items-center border px-2 py-0.5 font-mono text-[11px]"
                  style={{ borderColor: C.line, color: C.text }}
                >
                  {f}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>

          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: C.dim }}>
            {mode === "backward" ? "Goal" : "Rules"}
          </p>
          {mode === "backward" ? (
            <p className="mt-2 font-mono text-[12px]" style={{ color: "#c6f24e" }}>
              {TARGET}
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-1 font-mono text-[11px]" style={{ color: C.muted }}>
              {RULES.map((r) => (
                <li key={r.name} className="flex gap-2">
                  <span style={{ color: C.dim }}>{r.name}</span>
                  <span className="truncate">
                    {r.premises.join(" & ")} → {r.conclusion}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* card strip */}
        <div className="p-4 md:p-5">
          <div className="flex gap-2 overflow-x-auto pb-2 md:h-[400px]">
            {cards.map((c, i) => {
              const state = i < step ? "done" : i === step ? "active" : "next";
              const color = COLORS[i % COLORS.length];
              return (
                <motion.div
                  key={i}
                  ref={i === step ? activeRef : undefined}
                  animate={{ flexGrow: state === "active" ? 3 : 1 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="relative shrink-0 md:shrink md:basis-0 min-w-[120px] md:min-w-0 rounded-[14px] p-3.5 flex flex-col overflow-hidden"
                  style={{
                    background: state === "next" ? "#141412" : color,
                    color: state === "next" ? C.dim : "#0d0d0b",
                    border:
                      state === "next"
                        ? "1px solid rgba(237,237,230,0.12)"
                        : "1px solid transparent",
                  }}
                >
                  <div className="flex items-start justify-between font-mono text-[9.5px] uppercase tracking-[0.08em]">
                    <span>({String(i + 1).padStart(2, "0")})</span>
                    <span>{state === "done" ? "✓" : state === "active" ? "•••" : c.tag}</span>
                  </div>

                  <div className="mt-auto pt-5">
                    <p
                      className={`font-black uppercase leading-[0.9] tracking-[-0.03em] break-words ${
                        state === "active" ? "text-[clamp(22px,2.6vw,40px)]" : "text-[15px]"
                      }`}
                    >
                      {c.title}
                    </p>
                    <AnimatePresence initial={false}>
                      {state === "active" && (
                        <motion.p
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.3, ease: EASE }}
                          className="mt-2 font-mono text-[11px] leading-snug"
                        >
                          {c.meta}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* player */}
      <div className="px-4 md:px-6 pb-4 md:pb-5">
        <div className="flex items-center gap-3 rounded-full bg-[#1a1a18] px-4 py-2 text-white">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="text-white/80 hover:text-white transition-colors"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <div className="flex-1 h-[3px] rounded-full bg-white/20 overflow-hidden">
            <motion.div
              className="h-full bg-white"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: EASE }}
            />
          </div>
          <span className="font-mono text-[11px] tabular-nums">
            {String(step + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}
          </span>
        </div>
      </div>
    </div>
  );
}
