"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import DerivationField from "@/components/derivation-field";

const LOOP_WORDS = ["derive", "prove", "explain", "repeat"];

const fade = (reduce: boolean | null, i: number) => ({
  initial: reduce ? false : { opacity: 0, y: 18, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.65, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] as const },
});

const spring = { type: "spring" as const, stiffness: 320, damping: 26 };

export default function HomePage() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setActive((i) => (i + 1) % LOOP_WORDS.length), 1700);
    return () => clearInterval(id);
  }, [reduce]);

  return (
    <div className="max-w-[1200px] mx-auto px-5">
      {/* ---------- lead story ---------- */}
      <section className="relative pt-12 md:pt-16 pb-14 grid lg:grid-cols-[1.25fr_1fr] gap-12 items-start">
        <DerivationField className="absolute inset-0 -z-10 h-full w-full" />
        <div className="relative">
          <div className="flex items-center gap-3 mb-7">
            <span className="pill-live">
              <span className="dot" />
              Runs locally
            </span>
            <span className="pill">Python standard library</span>
          </div>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(14px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="display text-[clamp(52px,8vw,96px)] leading-[0.98] tracking-[-0.03em]"
          >
            Reasoning
            <br />
            you can{" "}
            <span className="relative inline-block italic">
              audit
              <motion.span
                aria-hidden
                className="absolute inset-x-0 bottom-2 h-[3px] bg-accent origin-left"
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.7, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </span>
            .
          </motion.h1>

          <motion.p
            {...fade(reduce, 0)}
            className="mt-8 text-[16px] leading-relaxed text-ink-soft max-w-[50ch]"
          >
            A forward-chaining engine for propositional logic. Give it facts and if–then
            rules; it derives every conclusion that must follow, records each step, and
            explains the path behind any answer.
          </motion.p>

          <motion.div {...fade(reduce, 1)} className="mt-8 flex items-center gap-4">
            <Link href="/workbench" className="btn-primary no-underline">
              Open the workbench →
            </Link>
            <Link href="/guide" className="btn no-underline">
              How it works
            </Link>
          </motion.div>

          <motion.div
            {...fade(reduce, 2)}
            className="mt-10 pt-5 border-t border-hairline flex flex-wrap gap-x-8 gap-y-2 spec text-muted"
          >
            <span><b className="text-ink">2</b> inference rules</span>
            <span><b className="text-ink">16</b> automated tests</span>
            <span><b className="text-ink">0</b> dependencies</span>
          </motion.div>
        </div>

        {/* kinetic type */}
        <motion.div {...fade(reduce, 1)} className="relative self-start pt-2">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-2 -top-12 display text-[150px] leading-none text-hairline select-none"
          >
            ∴
          </span>
          <div className="relative">
            <div className="flex items-baseline justify-between mb-6">
              <p className="label">The loop</p>
              <p className="label flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-blink" />
                {String(active + 1).padStart(2, "0")} / 04
              </p>
            </div>

            <ul className="display italic leading-[1.04] tracking-tight text-[clamp(42px,5.4vw,66px)]">
              {LOOP_WORDS.map((w, i) => {
                const on = active === i;
                return (
                  <li key={w} className="flex items-baseline gap-4">
                    <span className="font-mono not-italic text-[10px] text-muted-2 w-5 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      aria-hidden={!on}
                      className={`transition-[color,transform] duration-500 ${
                        on ? "text-ink translate-x-1" : "text-transparent"
                      }`}
                      style={{ WebkitTextStroke: on ? "0" : "1px var(--muted-2)" }}
                    >
                      {w}
                      {on && <span className="not-italic text-accent">.</span>}
                    </span>
                  </li>
                );
              })}
            </ul>

            <p className="mt-6 text-[14px] text-muted leading-relaxed max-w-[38ch]">
              Every conclusion is derived by a rule, stored once, and traceable to the facts
              it used.
            </p>
            <div className="mt-8 pt-4 border-t border-hairline flex items-center justify-between spec !text-[10px] text-muted-2">
              <span>forward chaining</span>
              <span>until fixpoint</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ---------- 01 the two rules ---------- */}
      <section className="pt-16 pb-14">
        <motion.div {...fade(reduce, 0)} className="flex items-baseline gap-4 mb-10 border-b border-hairline pb-4">
          <span className="spec text-accent">01</span>
          <h2 className="display text-[clamp(30px,4.5vw,52px)] leading-none tracking-tight">
            Two rules, applied relentlessly
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 md:divide-x md:divide-hairline gap-8 md:gap-0">
          {[
            { n: "R¹", name: "Modus Ponens", prem: "P → Q", given: "P", out: "Q", body: "If a rule says P implies Q and P is known, then Q is true. This is the rule that drives chains forward." },
            { n: "R²", name: "Modus Tollens", prem: "P → Q", given: "~Q", out: "~P", body: "If P implies Q but Q is known to be false, then P cannot be true. Negation is written with a leading ~." },
          ].map((r, i) => (
            <motion.div
              key={r.name}
              {...fade(reduce, i)}
              whileHover={reduce ? undefined : { y: -3 }}
              transition={spring}
              className={`${i === 0 ? "md:pr-10" : "md:pl-10"}`}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="label !text-ink">{r.name}</h3>
                <span className="display text-[26px] text-accent leading-none">{r.n}</span>
              </div>
              <div className="font-mono text-[14px] leading-loose">
                <div className="flex gap-8 border-b border-hairline pb-2.5">
                  <span>{r.prem}</span>
                  <span className="text-muted">{r.given}</span>
                </div>
                <div className="pt-2.5 font-bold text-[16px]">⊢ {r.out}</div>
              </div>
              <p className="mt-5 text-[13.5px] text-muted leading-relaxed">{r.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------- 02 starter kb ---------- */}
      <section className="pt-14 pb-14 border-t border-hairline">
        <motion.div {...fade(reduce, 0)} className="flex items-baseline gap-4 mb-3 border-b border-hairline pb-4">
          <span className="spec text-accent">02</span>
          <h2 className="display text-[clamp(30px,4.5vw,52px)] leading-none tracking-tight">
            A starter knowledge base
          </h2>
        </motion.div>
        <motion.p {...fade(reduce, 1)} className="text-muted max-w-[60ch] my-8">
          Every session begins with a small weather example. Just facts and rules —
          the workbench shows what one run derives from them.
        </motion.p>

        <div className="grid md:grid-cols-2 gap-10">
          <motion.div {...fade(reduce, 0)}>
            <p className="label mb-3">Given</p>
            <div className="card divide-y divide-hairline">
              <div className="px-5 py-3 font-mono text-[12.5px] flex items-center gap-3">
                <span className="chip chip--tag">fact</span>RAIN
              </div>
              {[
                ["R1", "RAIN → WET_GROUND"],
                ["R2", "WET_GROUND → SLIPPERY"],
                ["R3", "SLIPPERY → ~SAFE_TO_RUN"],
              ].map(([n, r]) => (
                <div key={n} className="px-5 py-3 font-mono text-[12.5px] flex items-center gap-3">
                  <span className="chip chip--tag">{n}</span>
                  <span className="ml-auto">{r}</span>
                </div>
              ))}
            </div>
            <p className="spec mt-3 text-muted-2 flex items-center gap-2 !text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-proof" /> loaded when the server starts
            </p>
          </motion.div>

          <motion.div {...fade(reduce, 1)}>
            <p className="label mb-3">One run derives</p>
            <ol className="card divide-y divide-hairline">
              {[
                ["WET_GROUND", "via MP on R1"],
                ["SLIPPERY", "via MP on R2"],
                ["~SAFE_TO_RUN", "via MP on R3"],
              ].map(([f, why], i, arr) => (
                <li key={f} className="px-5 py-3 font-mono text-[12.5px] flex items-baseline gap-3">
                  <span className="text-muted-2">{String(i + 1).padStart(2, "0")}</span>
                  <span className={i === arr.length - 1 ? "text-proof font-bold" : ""}>{f}</span>
                  <span className="ml-auto text-muted-2 text-[10.5px]">{why}</span>
                </li>
              ))}
            </ol>
            <p className="spec mt-3 text-muted-2 flex items-center gap-2 !text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-proof" /> three conclusions · no duplicates
            </p>
          </motion.div>
        </div>
      </section>

      {/* ---------- 03 engine rules ---------- */}
      <section className="pt-14 pb-14 border-t border-hairline">
        <motion.div {...fade(reduce, 0)} className="flex items-baseline gap-4 mb-3 border-b border-hairline pb-4">
          <span className="spec text-accent">03</span>
          <h2 className="display text-[clamp(30px,4.5vw,52px)] leading-none tracking-tight">
            The engine, describing itself
          </h2>
        </motion.div>
        <motion.p {...fade(reduce, 1)} className="text-muted max-w-[60ch] my-8">
          The System rules example encodes the engine&apos;s own behaviour as propositions —
          then derives those facts with the same two rules.
        </motion.p>

        <motion.div {...fade(reduce, 2)} className="card overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse min-w-[560px]">
            <tbody className="divide-y divide-hairline">
              {[
                ["Modus Ponens may fire", "all_premises_known & conclusion_absent → modus_ponens_fires"],
                ["The conclusion is derived", "modus_ponens_fires → fact_derived"],
                ["A derived fact is stored once", "fact_derived → stored_once"],
                ["A duplicate is ignored", "fact_derived & already_known → duplicate_skipped"],
                ["Modus Tollens may fire", "negated_conclusion_known & other_premises_known → modus_tollens_fires"],
                ["The negated premise is derived", "modus_tollens_fires → negated_premise_derived"],
              ].map(([b, r]) => (
                <tr key={b} className="hover:bg-paper-2 transition-colors">
                  <td className="px-5 py-3 text-muted w-[38%]">{b}</td>
                  <td className="px-5 py-3 font-mono">{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </section>

      {/* ---------- 04 features ---------- */}
      <section className="pt-14 pb-16 border-t border-hairline">
        <motion.div {...fade(reduce, 0)} className="flex items-baseline gap-4 mb-10 border-b border-hairline pb-4">
          <span className="spec text-accent">04</span>
          <h2 className="display text-[clamp(30px,4.5vw,52px)] leading-none tracking-tight">
            Built to be checked
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-4 gap-8">
          {[
            ["Premise validation", "A rule fires only when every premise is already known. Missing premises derive nothing."],
            ["Duplicate prevention", "The same fact is never derived or stored twice, so the loop always terminates."],
            ["Contradiction detection", "If X and ~X are both known, the workbench warns instead of silently picking a side."],
            ["Proof paths", "Each derived fact remembers its rule; queries walk those links back to the given facts."],
          ].map(([t, b], i) => (
            <motion.div
              key={t}
              {...fade(reduce, i)}
              whileHover={reduce ? undefined : { y: -3 }}
              transition={spring}
              className="border-t-2 border-ink pt-4"
            >
              <p className="spec text-accent mb-2">0{i + 1}</p>
              <h3 className="display text-[19px] leading-tight mb-2">{t}</h3>
              <p className="text-[13px] text-muted leading-relaxed">{b}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------- ink CTA ---------- */}
      <section className="band -mx-5 px-5 py-14">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between flex-wrap gap-6">
          <p className="display text-[clamp(26px,4vw,44px)] leading-tight max-w-[22ch]">
            16 automated tests. Every promise checked.
          </p>
          <Link
            href="/guide"
            className="btn no-underline"
          >
            Read the guide →
          </Link>
        </div>
      </section>
    </div>
  );
}
