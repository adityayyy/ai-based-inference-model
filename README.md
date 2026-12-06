# AI-Based Logical Reasoning Using Inference Rules

A small reasoning engine in Python. You tell it **facts** (things that are true)
and **rules** (if-then statements), and it works out what else must be true.
It uses two classic inference rules from propositional logic:

| Rule | Shape | Plain English |
|------|-------|---------------|
| **Modus Ponens** | `P -> Q` and `P` | If "rain implies wet ground" and it is raining, then the ground is wet. |
| **Modus Tollens** | `P -> Q` and `~Q` | If "rain implies wet ground" and the ground is *not* wet, then it is *not* raining. |

`~` means NOT, so `~B` is "B is false". `&` means AND, so `A & B -> C` is a
compound premise. Everything is written as text, e.g. `A -> B`.

## The files

| File | What is in it |
|------|---------------|
| `engine.py` | The brain: `Rule`, `KnowledgeBase`, `InferenceEngine`, `negate()`, `parse_rule()` |
| `main.py` | Interactive terminal menu (options 1–8) |
| `run.py` | One command to start everything: API + frontend, Ctrl+C stops both |
| `start.bat` | Windows double-click wrapper around `run.py` |
| `webui.py` | Local JSON API server (binds to `127.0.0.1` only) |
| `web/` | Next.js frontend: home, workbench and guide, with its own stateless API (`web/src/lib/engine.ts` is a port of `engine.py`) |
| `ui/` | Legacy static pages, no longer served — kept for reference only |
| `demo.py` | Runs all 8 demo cases automatically — the best thing to show your professor |
| `test_engine.py` | 16 automated unit tests |
| `README.md` | This document |

Only Python 3.8+ is needed for the CLI and tests. The website needs
Node.js 18+ for the Next.js frontend.

## How to start

One command runs everything (first time only: `cd web && npm install`):

```bash
python run.py
```

It starts the Python API at `http://127.0.0.1:8765` and the Next.js site at
`http://localhost:3000`, opens the site, and stops both on Ctrl+C. On Windows
you can also double-click **`start.bat`**. Options: `--port 9000`,
`--no-browser`.

### Or start them separately

Terminal 1:
```bash
python webui.py          # Python API at http://127.0.0.1:8765
```

Terminal 2 (from the `web/` folder):
```bash
cd web
npm run dev              # Next.js at http://localhost:3000
```

The engine on its own:
```bash
python demo.py            # automatic showcase of every case (no typing)
python main.py            # interactive terminal menu
python -m unittest -v     # 16 automated tests
```

## How to use the menu

```
1. Add fact                 # type A, or ~B for a negated fact
2. Add rule                 # type A -> B, or A & B -> C
3. Run inference            # fires every rule until nothing new appears
4. Show derived facts       # facts found + which rule produced each
5. Show inference trace     # the step-by-step log
6. Reset                    # empty the knowledge base
7. Load a built-in demo     # 1 = chain A->B->C->D, 2 = Modus Tollens
8. Prove a query            # "Can C be proven?" plus the proof path
0. Quit
```

Typical session: choose `7`, press Enter (demo 1), choose `3`, then `5`, then `8`
and type `D`.

## Web interface

The website is a Next.js app in `web/`. It carries its own copy of the reasoning
engine as TypeScript (`web/src/lib/engine.ts`, a faithful port of `engine.py`)
exposed through stateless API routes (`web/src/app/api/[...path]/route.ts`): the
browser sends the whole knowledge-base snapshot with each request, so nothing
needs server memory. `webui.py` is the standalone Python API for the CLI and
external callers; the site does not depend on it. `start.bat` / `python run.py`
runs everything.

### Deploying to Vercel

Import the repository, set **Root Directory** to `web/`, and deploy - no
environment variables or external services are needed. The production build
(`npm run build`) emits the pages statically and the API as one dynamic
function.

- **Home (`/`)** explains both inference rules, shows the preloaded weather
  knowledge base, the rules that describe the engine's own behaviour, and the
  features the tests cover.
- **Workbench (`/workbench`)** is the tool. Facts and rules are entered in the
  left column (above the results on phones). Four named examples load with one
  click: the starter weather KB, the textbook chain, Modus Tollens, and the
  system rules. Run inference to derive everything reachable; the trace records
  each firing, and Ask proves a query with its full path.
- **Guide (`/guide`)** has the algorithm, the trace format, the proof format and
  short answers to likely viva questions.

The site opens with the weather KB already loaded, so the first run works
immediately. Reset empties the knowledge base; load an example to repopulate it.
The layout is responsive: a two-column workbench on desktop and tablet, one
column on phones, with tables that wrap instead of scrolling sideways. Both a
light and a dark theme are available from the toggle in the masthead.

### What is preloaded

The starter knowledge base, loaded when the server starts:

```
fact  RAIN
R1    RAIN -> WET_GROUND
R2    WET_GROUND -> SLIPPERY
R3    SLIPPERY -> ~SAFE_TO_RUN
```

One run derives `WET_GROUND`, `SLIPPERY` and `~SAFE_TO_RUN` in three steps.
The **System rules** example instead encodes how the engine itself reasons:

```
facts: all_premises_known, conclusion_absent, negated_conclusion_known,
       other_premises_known, already_known

all_premises_known & conclusion_absent -> modus_ponens_fires
modus_ponens_fires -> fact_derived
fact_derived -> stored_once
fact_derived & already_known -> duplicate_skipped
negated_conclusion_known & other_premises_known -> modus_tollens_fires
modus_tollens_fires -> negated_premise_derived
```

Run it and the engine derives `MODUS_PONENS_FIRES`, `FACT_DERIVED`,
`STORED_ONCE`, `MODUS_TOLLENS_FIRES`, `NEGATED_PREMISE_DERIVED` and
`DUPLICATE_SKIPPED` — facts about its own inference behaviour, produced by the
same two rules.

## What actually happens when you press 3 (beginner explanation)

`InferenceEngine.run()` does this, in order:

1. **Repeat a full pass over the rules.**
2. For each rule, try **Modus Ponens**: is *every* premise already known? Is the
   conclusion *not* known yet? If yes, add the conclusion as a derived fact and
   write a trace line. (No conclusion known -> no inference. That is the
   "premise validation" rule.)
3. Then try **Modus Tollens** on the same rule: is `~conclusion` known, and are
   all the *other* premises known? If yes, add `~premise`.
4. If the pass added anything, do another pass — because the new facts may unlock
   more rules. This is **forward chaining**. When a full pass adds nothing, stop.
5. Every derived fact is stored in `KnowledgeBase.derived` as
   `{fact: rule name}`, and a second derivation of the same fact is skipped
   (**duplicate prevention**).

So for `A` and the rules `A -> B`, `B -> C`, `C -> D`, the first pass only fires
`A -> B` (B is new). The second pass fires `B -> C`, the third pass fires
`C -> D`, the fourth adds nothing and the engine stops.

The trace line format is exactly:

```
Step 1: Modus Ponens on R1 (A -> B) using fact A, derived B
```

## Example input / output

Facts: `A`. Rules: `A -> B`, `B -> C`, `C -> D`. Run inference → trace:

```
Step 1: Modus Ponens on R1 (A -> B) using fact A, derived B
Step 2: Modus Ponens on R2 (B -> C) using fact B, derived C
Step 3: Modus Ponens on R3 (C -> D) using fact C, derived D
```

Query `D`:

```
PROVEN
  A given as fact
  B via Modus Ponens on R1 (A -> B)
  C via Modus Ponens on R2 (B -> C)
  D via Modus Ponens on R3 (C -> D)
```

Modus Tollens (facts `~B`, rule `A -> B`):

```
Step 1: Modus Tollens on R1 (A -> B) using fact ~B, derived ~A
```

Contradiction (facts `A`, `~B`, rule `A -> B`):

```
Step 1: Modus Ponens on R1 (A -> B) using fact A, derived B
Step 2: Modus Tollens on R1 (A -> B) using fact ~B, derived ~A
! Contradiction: both A and ~A are known
! Contradiction: both B and ~B are known
```

## 5-minute showcase plan for the professor

1. **Say what it is (30 s).** "A forward-chaining inference engine in Python that
   applies Modus Ponens and Modus Tollens to facts and if-then rules."
2. **Run `python demo.py` (2 min).** Walk down the cases: 1 and 2 are the two
   rules, 3 shows it refuses to infer with a missing premise, 4 shows irrelevant
   facts do nothing, 5 shows the chain with the full trace and proof path,
   6 shows contradiction warnings, 7–8 show compound premises.
3. **Run `python -m unittest -v` (30 s).** "16 automated tests, all pass,
   including the five required cases."
4. **Open the site (1 min).** `python webui.py` opens the home page. Open the
   workbench, load the starter KB, run inference, show the three trace steps,
   prove `~SAFE_TO_RUN`, then load the **System rules** example and run it — the
   engine derives facts about its own behaviour. This is the same engine the
   tests cover.
5. **Open `engine.py` (1 min).** Point at `_modus_ponens` and `_modus_tollens`:
   the premise check, the duplicate check, and the `while changed` loop.
   The terminal menu (`python main.py`) is there if a pure-CLI demo is wanted.

## Likely viva questions and short answers

- **Why forward chaining?** Data-driven: start from known facts and derive
  everything reachable. It matches this task (derive conclusions from premises)
  and naturally produces the step-by-step trace.
- **Why repeat the loop?** One pass only sees facts known when that rule was
  examined. New facts can enable rules checked earlier in the same pass, so we
  keep passing until nothing changes.
- **How do you prevent duplicates?** Before storing, check
  `fact in kb.known()`. The same check also stops a rule from re-firing forever.
- **How do you know an inference is valid?** Modus Ponens requires *all*
  premises present and the conclusion absent; Modus Tollens requires the negated
  conclusion plus all other premises. Otherwise nothing is derived (test cases
  3 and 4).
- **What is a contradiction?** `X` and `~X` both known. The engine does not
  silently pick one — it reports both, because the knowledge base is then
  inconsistent.
- **What is the proof path?** Every derived fact remembers the rule that made
  it; `prove()` follows those links back to the given facts.
- **Limitation?** Only these two rules — no resolution, no variables/quantifiers.
  Compound premises are conjunctions only (no `OR`).

## Test results

```
Ran 16 tests in 0.002s

OK
```

Covered: the five required cases (Modus Ponens, Modus Tollens, missing premise,
irrelevant premises, multi-step chain) plus duplicate prevention, negation
helpers, contradiction detection, compound premises (both rules), query proof
paths, reset, and rejection of malformed input.

## Limits

- Atoms are case-insensitive and stored uppercase; one `~` per literal.
- The web UI needs `webui.py` running; it is not a packaged desktop app.
- Malformed input prints a message instead of crashing.
