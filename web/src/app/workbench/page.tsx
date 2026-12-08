"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Plus, Play, RotateCcw, CornerDownLeft } from "lucide-react";
import { api, type KBState, type ProveResult } from "@/lib/api";

const EXAMPLES = [
  { id: "1", lbl: "Starter knowledge base", code: "RAIN → WET_GROUND → SLIPPERY", target: "~SAFE_TO_RUN" },
  { id: "2", lbl: "Textbook chain", code: "A → B → C → D", target: "D" },
  { id: "3", lbl: "Modus Tollens", code: "~B with A → B", target: "~A" },
  { id: "4", lbl: "System rules", code: "how the engine reasons", target: "duplicate_skipped" },
  { id: "5", lbl: "Fault diagnosis", code: "hot engine, bad temp reading", target: "stop_now" },
  { id: "6", lbl: "Project planning", code: "team ready, no kickoff", target: "internal_only" },
];

export default function WorkbenchPage() {
  const reduce = useReducedMotion();
  const [state, setState] = useState<KBState | null>(null);
  const [factInput, setFactInput] = useState("");
  const [ruleInput, setRuleInput] = useState("");
  const [proveInput, setProveInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proof, setProof] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const askRef = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let data = (await api("/state")) as KBState;
      // Open with results already on screen: if the knowledge base has
      // rules but nothing has been derived yet, run inference once.
      if (data.rules.length > 0 && data.derived.length === 0) {
        data = (await api("/run", data, {})) as KBState;
      }
      setState(data);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // `from` lets callers chain actions before React has re-rendered the state.
  const send = async (path: string, body?: unknown, from?: KBState | null) => {
    setLoading(true);
    try {
      const data = await api(path, from ?? state, body);
      setState(data.state ?? data);
      setError(null);
      return (data.state ?? data) as KBState;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const prove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proveInput.trim()) return;
    setLoading(true);
    try {
      const data = (await api("/prove", state, { query: proveInput.trim() })) as ProveResult;
      setState(data.state);
      setProof({ ok: data.ok, lines: data.lines });
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // One click per example: load it, run inference, then prove its target fact
  // so the proof path is on screen without typing anything.
  const loadExample = async (ex: (typeof EXAMPLES)[number]) => {
    setProof(null);
    const loaded = await send("/demo", { which: ex.id });
    if (!loaded) return;
    const ran = await send("/run", {}, loaded);
    if (!ran) return;
    setProveInput(ex.target);
    try {
      const data = (await api("/prove", ran, { query: ex.target })) as ProveResult;
      setState(data.state);
      setProof({ ok: data.ok, lines: data.lines });
      setError(null);
      // On stacked (mobile) layouts the Ask panel is far below the examples.
      if (window.matchMedia("(max-width: 1023px)").matches) {
        askRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  if (!state) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 py-24 flex items-center gap-3">
        <span className="w-2 h-2 rounded-full bg-proof animate-blink" />
        <span className="label">Connecting to the reasoning engine…</span>
      </div>
    );
  }

  const { facts, rules, derived, steps, contradictions, notice } = state;

  return (
    <div className="max-w-[1100px] mx-auto px-5 py-12">
      {/* head */}
      <header className="flex items-start justify-between gap-6 flex-wrap mb-8">
        <div>
          <p className="label mb-2">Workbench</p>
          <h1 className="text-[clamp(34px,5vw,56px)] font-extrabold tracking-[-0.035em] leading-[0.98]">
            Work out what follows<span className="text-muted-2">.</span>
          </h1>
          <p className="mt-3 text-[15px] text-muted max-w-[56ch]">
            Facts and rules in. Every conclusion that must hold comes out, with each step and
            the path behind any answer.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button className="btn-primary" onClick={() => send("/run", {})} disabled={loading}>
            <Play className="w-3.5 h-3.5" /> Run inference
          </button>
          <button className="btn" onClick={() => send("/reset", {})} disabled={loading}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </header>

      {/* status bar */}
      <div className="card px-5 py-3 flex items-center gap-4 flex-wrap text-[12.5px] mb-8">
        {contradictions.length > 0 ? (
          <span className="flex items-center gap-2 text-warn font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-warn" />
            Contradiction detected — both sides reported
          </span>
        ) : (
          <span className="flex items-center gap-2 text-proof font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-proof" />
            Engine ready
          </span>
        )}
        {notice && <span className="text-muted border-l border-hairline pl-4">{notice}</span>}
        <span className="ml-auto font-mono text-[11px] text-muted-2">
          {facts.length}f · {rules.length}r · {derived.length}c
        </span>
      </div>

      {error && (
        <div className="mb-6 px-4 py-3 rounded-[12px] border border-warn bg-warn-soft text-warn text-[13px]">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] gap-7 items-start">
        {/* input column */}
        <aside className="flex flex-col gap-5 min-w-0">
          <section className="card p-5">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="label !text-ink">Facts</h2>
              <span className="font-mono text-[11px] text-muted-2">{facts.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-4 min-h-[26px]">
              {facts.length === 0 ? (
                <span className="text-[12.5px] text-muted-2">No facts yet.</span>
              ) : (
                facts.map((f: string) => (
                  <span key={f} className="chip">
                    {f}
                  </span>
                ))
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!factInput.trim()) return;
                if (await send("/add_fact", { fact: factInput.trim() })) setFactInput("");
              }}
              className="flex gap-2"
            >
              <input
                className="input flex-1"
                value={factInput}
                onChange={(e) => setFactInput(e.target.value)}
                placeholder="A, or ~B"
                autoComplete="off"
                spellCheck={false}
                aria-label="Add a fact"
              />
              <button className="btn !px-3" type="submit" aria-label="Add fact">
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <p className="mt-2 text-[11.5px] text-muted-2">Prefix ~ for “not”, as in ~B.</p>
          </section>

          <section className="card p-5">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="label !text-ink">Rules</h2>
              <span className="font-mono text-[11px] text-muted-2">{rules.length}</span>
            </div>
            <ul className="mb-4 flex flex-col gap-1.5">
              {rules.length === 0 ? (
                <li className="text-[12.5px] text-muted-2">No rules yet.</li>
              ) : (
                rules.map((r: any) => (
                  <li key={r.name} className="flex items-baseline gap-2.5 rounded-[10px] bg-paper-2 border border-hairline px-3 py-2 font-mono text-[12px]">
                    <span className="text-muted-2">{r.name}</span>
                    <span className="truncate min-w-0">
                      {r.premises.join(" ∧ ")} → {r.conclusion}
                    </span>
                  </li>
                ))
              )}
            </ul>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!ruleInput.trim()) return;
                if (await send("/add_rule", { text: ruleInput.trim() })) setRuleInput("");
              }}
              className="flex gap-2"
            >
              <input
                className="input flex-1"
                value={ruleInput}
                onChange={(e) => setRuleInput(e.target.value)}
                placeholder="A -> B"
                autoComplete="off"
                spellCheck={false}
                aria-label="Add a rule"
              />
              <button className="btn !px-3" type="submit" aria-label="Add rule">
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <p className="mt-2 text-[11.5px] text-muted-2">Two premises: A &amp; B -&gt; C.</p>
          </section>

          <section className="card p-5">
            <h2 className="label !text-ink mb-3">Examples</h2>
            <div className="flex flex-col gap-1.5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => loadExample(ex)}
                  disabled={loading}
                  className="text-left rounded-[10px] border border-transparent px-3 py-2 hover:bg-paper-2 hover:border-hairline transition-all group disabled:opacity-60"
                >
                  <span className="block text-[13px] font-semibold">{ex.lbl}</span>
                  <span className="block text-[11px] font-mono text-muted-2 group-hover:text-muted">
                    {ex.code}
                  </span>
                  <span className="block text-[10.5px] font-mono text-muted-2">
                    ⊢ proves {ex.target}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="label !text-ink mb-3">Rules applied</h2>
            <dl className="flex flex-col gap-2 font-mono text-[12px]">
              {[
                ["Modus Ponens", "P → Q, P", "⊢ Q"],
                ["Modus Tollens", "P → Q, ~Q", "⊢ ~P"],
              ].map(([t, pre, out]) => (
                <div key={t} className="flex items-baseline justify-between rounded-[10px] bg-paper-2 border border-hairline px-3 py-2">
                  <dt className="text-muted text-[11px]">{t}</dt>
                  <dd>
                    {pre} <b className="text-proof">{out}</b>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>

        {/* output column */}
        <main className="flex flex-col gap-6 min-w-0">
          {/* conclusions */}
          <section className="card p-6">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="text-[15px] font-bold">Conclusions</h2>
              <span className="font-mono text-[11px] text-muted-2">
                {derived.length} {derived.length === 1 ? "fact" : "facts"}
              </span>
            </div>
            <AnimatePresence mode="wait">
              {derived.length === 0 ? (
                <motion.p
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-[13px] text-muted-2 py-3 border-y border-hairline"
                >
                  Nothing derived yet. Press Run inference.
                </motion.p>
              ) : (
                <motion.ul
                  key="list"
                  initial={reduce ? false : { opacity: 0, y: 8, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="divide-y divide-hairline border-y border-hairline"
                >
                  {derived.map((d: any, i: number) => (
                    <li key={i} className="py-2.5 flex items-center gap-3 font-mono text-[13px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-proof" />
                      <span>{d.fact}</span>
                      <span className="ml-auto chip chip--tag">from {d.rule}</span>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </section>

          {/* trace */}
          <section className="card p-6">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="text-[15px] font-bold">Proof trace</h2>
              <span className="font-mono text-[11px] text-muted-2">in order</span>
            </div>
            {steps.length === 0 ? (
              <p className="text-[13px] text-muted-2 py-3 border-y border-hairline">
                Each rule that fires is recorded here, step by step.
              </p>
            ) : (
              <ol className="flex flex-col gap-2">
                {steps.map((st: any, i: number) => (
                  <motion.li
                    key={i}
                    initial={reduce ? false : { opacity: 0, x: -10, filter: "blur(5px)" }}
                    animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                    transition={{ delay: i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-[12px] bg-paper-2 border border-hairline px-3.5 py-3 flex gap-3 font-mono text-[12px] items-start"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-ink text-bg text-[10px] font-bold">
                      {st.step}
                    </span>
                    <span className="leading-relaxed min-w-0">
                      <b className="font-sans font-bold">{st.method}</b>
                      <span className="text-muted"> on </span>
                      <span className="chip chip--tag !py-0">{st.rule}</span>
                      <span className="text-muted"> ({st.rule_text}) using </span>
                      {st.used.join(" & ")}
                      <span className="text-muted"> → </span>
                      <span className="chip chip--proof !py-0">{st.derived}</span>
                    </span>
                  </motion.li>
                ))}
              </ol>
            )}
          </section>

          {/* ask */}
          <section className="card p-6" ref={askRef}>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="text-[15px] font-bold">Ask</h2>
              <span className="font-mono text-[11px] text-muted-2">Is it provable, and by what path?</span>
            </div>
            <form onSubmit={prove} className="flex gap-2 max-w-[520px]">
              <input
                className="input flex-1"
                value={proveInput}
                onChange={(e) => setProveInput(e.target.value)}
                placeholder="Fact to prove, e.g. ~SAFE_TO_RUN"
                autoComplete="off"
                spellCheck={false}
                aria-label="Fact to prove"
              />
              <button className="btn" type="submit" disabled={loading}>
                Prove <CornerDownLeft className="w-3.5 h-3.5" />
              </button>
            </form>

            {proof && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 rounded-[12px] border border-hairline overflow-hidden"
              >
                <div
                  className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] border-b border-hairline ${
                    proof.ok ? "bg-proof-soft text-proof" : "bg-warn-soft text-warn"
                  }`}
                >
                  {proof.ok ? "Proven" : "Not proven"}
                </div>
                <ol className="font-mono text-[12px] bg-paper">
                  {proof.lines.map((line, i) => (
                    <li
                      key={i}
                      className={`px-4 py-2 border-b border-hairline last:border-0 ${
                        proof.ok && i === proof.lines.length - 1 ? "text-proof font-bold" : "text-ink-soft"
                      }`}
                    >
                      {line.replace(/->/g, "→").replace(/&/g, "∧")}
                    </li>
                  ))}
                </ol>
              </motion.div>
            )}
          </section>

          <p className="text-[12px] text-muted-2">
            Forward chaining with Modus Ponens and Modus Tollens. Duplicate conclusions are never
            stored; contradictions are reported, not hidden.
          </p>
        </main>
      </div>
    </div>
  );
}
