import Link from "next/link";

const LOOP = [
  "Take the next rule and check its premises against every known fact.",
  "Try Modus Ponens. If all premises are known and the conclusion is not, derive the conclusion.",
  "Try Modus Tollens. If the negated conclusion is known and all other premises are known, derive the negation of the missing premise.",
  "Repeat the pass. New facts can unlock rules that were checked earlier, so a new pass is required.",
  "Stop when a full pass adds nothing. Duplicate facts are refused before they are stored, so the loop always terminates.",
];

const VIVA = [
  ["Why forward chaining?", "It is data-driven: start from known facts and derive everything reachable. It fits the task and produces the step-by-step trace naturally."],
  ["Why repeat the loop?", "One pass only sees facts known when each rule was examined. New facts can enable rules checked earlier in the same pass."],
  ["How are duplicates prevented?", "Before storing, the engine checks whether the fact is already known. The same check stops a rule from re-firing forever."],
  ["When is an inference valid?", "Modus Ponens needs every premise present and the conclusion absent. Modus Tollens needs the negated conclusion plus every other premise. Otherwise nothing is derived."],
  ["What happens on a contradiction?", "If X and ~X are both known, the engine reports both. It does not silently choose one, because the knowledge base is then inconsistent."],
  ["What is not supported?", "Only Modus Ponens and Modus Tollens. No resolution, no variables or quantifiers; compound premises are conjunctions only, with no OR."],
];

const SYSTEM = [
  ["Modus Ponens may fire", "all_premises_known & conclusion_absent → modus_ponens_fires"],
  ["The conclusion is derived", "modus_ponens_fires → fact_derived"],
  ["A derived fact is stored once", "fact_derived → stored_once"],
  ["A duplicate is ignored", "fact_derived & already_known → duplicate_skipped"],
  ["Modus Tollens may fire", "negated_conclusion_known & other_premises_known → modus_tollens_fires"],
  ["The negated premise is derived", "modus_tollens_fires → negated_premise_derived"],
];

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="py-10 border-t border-hairline first:border-0">
      <div className="flex items-baseline gap-4 mb-5">
        <span className="font-mono text-[12px] text-muted-2">{n}</span>
        <h2 className="text-[clamp(22px,2.8vw,30px)] font-extrabold tracking-tight">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function GuidePage() {
  return (
    <div className="max-w-[900px] mx-auto px-5">
      <header className="pt-16 md:pt-20 pb-6">
        <div className="flex flex-wrap gap-2 mb-6">
          <span className="pill-live">
            <span className="dot" />16 automated tests
          </span>
          <span className="pill">Forward chaining</span>
        </div>
        <h1 className="text-[clamp(40px,7vw,64px)] font-extrabold tracking-[-0.04em] leading-[0.98]">
          How the engine <span className="relative inline-block"><span className="relative z-10 px-1.5">reasons</span><span aria-hidden className="absolute inset-x-0 bottom-1 h-[0.4em] bg-accent rounded-[5px]" /></span>.
        </h1>
        <p className="mt-5 text-[16px] text-ink-soft max-w-[62ch] leading-relaxed">
          One loop, two inference rules, and a record of every step. The short version of the
          algorithm, the trace format, and the questions a viva is likely to ask.
        </p>
      </header>

      <Section n="01" title="The loop">
        <p className="text-[14px] text-muted max-w-[64ch] mb-5">
          <code className="px-1.5 py-0.5 rounded-md bg-paper border border-hairline">InferenceEngine.run()</code>{" "}
          repeats a full pass over the rules until a pass adds nothing new. That is forward
          chaining: start from what is known and derive everything reachable.
        </p>
        <ol className="flex flex-col gap-2">
          {LOOP.map((step, i) => (
            <li key={i} className="card px-4 py-3.5 flex items-baseline gap-4">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft border border-hairline font-mono text-[11px] font-bold">
                {i + 1}
              </span>
              <span className="text-[13.5px] text-ink-soft leading-relaxed">
                <b className="text-ink">{step.split(". ")[0]}.</b>
                {step.split(". ").slice(1).join(". ")}
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section n="02" title="Trace format">
        <p className="text-[14px] text-muted max-w-[64ch] mb-4">
          Every derivation writes one line. The workbench renders the same information as rows;
          the terminal menu prints it verbatim.
        </p>
        <pre className="card !rounded-[14px] p-5 font-mono text-[12px] leading-relaxed overflow-x-auto text-ink-soft bg-paper-2">
{`Step 1: Modus Ponens on R1 (A -> B) using fact A, derived B
Step 2: Modus Ponens on R2 (B -> C) using fact B, derived C
Step 3: Modus Ponens on R3 (C -> D) using fact C, derived D`}
        </pre>
      </Section>

      <Section n="03" title="Proof paths">
        <p className="text-[14px] text-muted max-w-[64ch] mb-4">
          Each derived fact stores the name of the rule that produced it. A query follows those
          links backwards until it reaches facts the user asserted, so the answer arrives with its
          justification.
        </p>
        <pre className="card !rounded-[14px] p-5 font-mono text-[12px] leading-relaxed overflow-x-auto text-ink-soft bg-paper-2">
{`PROVEN
  A given as fact
  B via Modus Ponens on R1 (A -> B)
  C via Modus Ponens on R2 (B -> C)
∴ D via Modus Ponens on R3 (C -> D)`}
        </pre>
      </Section>

      <Section n="04" title="Rules about the engine">
        <p className="text-[14px] text-muted max-w-[64ch] mb-4">
          The System rules example encodes the engine&apos;s own behaviour as propositions. Run it
          and the engine derives facts about how it reasons.
        </p>
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse min-w-[560px]">
            <tbody className="divide-y divide-hairline">
              {SYSTEM.map(([b, r]) => (
                <tr key={b}>
                  <td className="px-5 py-3 text-muted w-[38%]">{b}</td>
                  <td className="px-5 py-3 font-mono">{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n="05" title="Questions a viva will ask">
        <dl className="flex flex-col gap-2">
          {VIVA.map(([q, a]) => (
            <div key={q} className="card px-5 py-4">
              <dt className="font-bold text-[14px] mb-1">{q}</dt>
              <dd className="text-[13.5px] text-muted leading-relaxed">{a}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section n="06" title="Test results">
        <p className="text-[14px] text-muted max-w-[64ch] mb-4">
          The required cases — valid Modus Ponens, valid Modus Tollens, missing premise, irrelevant
          premises, multi-step chain — plus duplicate prevention, contradictions, compound premises
          and proof paths.
        </p>
        <pre className="card !rounded-[14px] p-5 font-mono text-[12px] leading-relaxed text-ink-soft bg-paper-2">
{`Ran 16 tests

OK`}
        </pre>
      </Section>

      <Section n="07" title="Run it yourself">
        <p className="text-[14px] text-muted max-w-[64ch] mb-4">
          Everything runs from the project folder with plain Python 3.8+. No packages to install.
        </p>
        <pre className="card !rounded-[14px] p-5 font-mono text-[12px] leading-relaxed overflow-x-auto text-ink-soft bg-paper-2">
{`python webui.py        # Python API server at 127.0.0.1:8765
cd web && npm run dev  # Next.js dev server at localhost:3000
python main.py         # terminal menu
python demo.py         # eight scripted cases
python -m unittest -v  # the test suite`}
        </pre>
        <div className="flex flex-wrap items-center gap-3 mt-6">
          <Link href="/workbench" className="btn-primary no-underline">
            Open the workbench
          </Link>
          <Link href="/" className="btn no-underline">
            Back to home
          </Link>
        </div>
      </Section>
    </div>
  );
}
