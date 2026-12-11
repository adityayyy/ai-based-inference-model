"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ReasoningCards } from "@/components/reasoning-cards";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function HomePage() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<"forward" | "backward">("forward");

  return (
    <div className="max-w-[1400px] mx-auto px-5">
      <section className="pt-10 md:pt-14 pb-8">
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="spec text-muted mb-4 flex items-center gap-2"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          22 · AI-Based Logical Reasoning Using Inference Rules
        </motion.p>

        <motion.h1
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.06, ease: EASE }}
          className="display text-[clamp(40px,6vw,76px)] leading-[0.95] max-w-[18ch]"
        >
          Watch an AI agent think<span className="text-accent">.</span>
        </motion.h1>
      </section>

      <motion.section
        initial={reduce ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.12, ease: EASE }}
        className="pb-14 md:pb-20"
      >
        <ReasoningCards mode={mode} onModeChange={setMode} />
      </motion.section>
    </div>
  );
}
