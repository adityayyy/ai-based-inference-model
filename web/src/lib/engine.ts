// TypeScript port of engine.py, so the web app is self-contained and can run
// on serverless hosts (Vercel). Keep behaviour identical to the Python engine.

export const NEG = "~";

export function normalizeLiteral(text: unknown): string {
  const raw = String(text ?? "").replace(/\s+/g, "").toUpperCase();
  if (!raw) throw new Error("empty literal");
  const atom = raw.startsWith(NEG) ? raw.slice(1) : raw;
  if (!atom) throw new Error(`invalid literal: '${raw}'`);
  if (atom.startsWith(NEG)) throw new Error(`nested negation not supported: '${raw}'`);
  if (/[&>,\-]/.test(atom)) throw new Error(`invalid literal: '${raw}'`);
  return raw;
}

export function negate(literal: string): string {
  const l = normalizeLiteral(literal);
  return l.startsWith(NEG) ? l.slice(1) : NEG + l;
}

export class Rule {
  premises: string[];
  conclusion: string;
  name: string | null;

  constructor(premises: string | string[], conclusion: string, name: string | null = null) {
    const list = typeof premises === "string" ? [premises] : premises;
    this.premises = list.map(normalizeLiteral);
    if (!this.premises.length) throw new Error("a rule needs at least one premise");
    this.conclusion = normalizeLiteral(conclusion);
    this.name = name;
  }

  toString() {
    return `${this.premises.join(" & ")} -> ${this.conclusion}`;
  }
}

export function parseRule(text: string, name: string | null = null): Rule {
  const source = String(text ?? "");
  if (!source.includes("->")) {
    throw new Error("rule must look like 'A -> B' or 'A & B -> C'");
  }
  const idx = source.indexOf("->");
  const left = source.slice(0, idx);
  const right = source.slice(idx + 2);
  if (right.includes("->")) throw new Error("rule must contain exactly one '->'");
  const premises = left
    .split(/[&,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!premises.length) {
    throw new Error("rule needs at least one premise on the left of '->'");
  }
  return new Rule(premises, right, name);
}

export class KnowledgeBase {
  facts = new Set<string>();
  rules: Rule[] = [];
  derived = new Map<string, string>();

  addFact(fact: string): boolean {
    const f = normalizeLiteral(fact);
    if (this.facts.has(f)) return false;
    this.facts.add(f);
    return true;
  }

  addRule(rule: Rule | string): Rule {
    const r = typeof rule === "string" ? parseRule(rule) : rule;
    if (r.name === null) r.name = `R${this.rules.length + 1}`;
    this.rules.push(r);
    return r;
  }

  known(): Set<string> {
    const known = new Set(this.facts);
    this.derived.forEach((_rule, fact) => known.add(fact));
    return known;
  }

  contradictionPairs(): [string, string][] {
    const known = this.known();
    const seen = new Map<string, [string, string]>();
    for (const f of Array.from(known)) {
      const n = negate(f);
      if (!known.has(n)) continue;
      const pair = ([f, n] as [string, string]).sort();
      seen.set(pair.join("|"), pair);
    }
    return Array.from(seen.values()).sort((a, b) =>
      a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])
    );
  }

  reset() {
    this.facts.clear();
    this.rules.length = 0;
    this.derived.clear();
  }
}

export type Step = {
  step: number;
  method: string;
  rule: string;
  rule_text: string;
  used: string[];
  derived: string;
};

export class InferenceEngine {
  kb: KnowledgeBase;
  trace: string[] = [];
  steps: Step[] = [];
  step = 0;

  constructor(kb: KnowledgeBase) {
    this.kb = kb;
  }

  run(): string[] {
    const newFacts: string[] = [];
    let changed = true;
    while (changed) {
      changed = false;
      for (const rule of this.kb.rules.slice()) {
        if (this.modusPonens(rule, newFacts)) changed = true;
        if (this.modusTollens(rule, newFacts)) changed = true;
      }
    }
    return newFacts;
  }

  contradictions(): string[] {
    return this.kb
      .contradictionPairs()
      .map(([a]) => `Contradiction: both ${a} and ${negate(a)} are known`);
  }

  prove(query: string): [boolean, string[]] {
    let q: string;
    try {
      q = normalizeLiteral(query);
    } catch (e) {
      return [false, [`Bad query: ${(e as Error).message}`]];
    }
    if (!this.kb.known().has(q)) {
      return [false, [`${q} cannot be proven from the current knowledge base.`]];
    }
    const lines: string[] = [];
    this.explain(q, lines, new Set());
    return [true, lines];
  }

  reset() {
    this.trace.length = 0;
    this.steps.length = 0;
    this.step = 0;
  }

  private modusPonens(rule: Rule, newFacts: string[]): boolean {
    const known = this.kb.known();
    if (!rule.premises.every((p) => known.has(p))) return false;
    if (known.has(rule.conclusion)) return false;
    this.record(rule.conclusion, rule, "Modus Ponens", [...rule.premises], newFacts);
    return true;
  }

  private modusTollens(rule: Rule, newFacts: string[]): boolean {
    const known = this.kb.known();
    const negConclusion = negate(rule.conclusion);
    if (!known.has(negConclusion)) return false;
    let derivedAny = false;
    for (const premise of rule.premises) {
      const others = rule.premises.filter((p) => p !== premise);
      if (!others.every((o) => known.has(o))) continue;
      const target = negate(premise);
      if (known.has(target)) continue;
      this.record(target, rule, "Modus Tollens", [negConclusion, ...others], newFacts);
      known.add(target);
      derivedAny = true;
    }
    return derivedAny;
  }

  private record(
    fact: string,
    rule: Rule,
    method: string,
    used: string[],
    newFacts: string[]
  ) {
    this.kb.derived.set(fact, rule.name as string);
    newFacts.push(fact);
    this.step += 1;
    const usedText = (used.length === 1 ? "fact " : "facts ") + used.join(" & ");
    this.trace.push(
      `Step ${this.step}: ${method} on ${rule.name} (${rule}) using ${usedText}, derived ${fact}`
    );
    this.steps.push({
      step: this.step,
      method,
      rule: rule.name as string,
      rule_text: String(rule),
      used: [...used],
      derived: fact,
    });
  }

  private explain(fact: string, lines: string[], seen: Set<string>) {
    if (seen.has(fact)) return;
    seen.add(fact);
    if (this.kb.facts.has(fact)) {
      lines.push(`${fact} given as fact`);
      return;
    }
    const rule = this.kb.rules.find((r) => r.name === this.kb.derived.get(fact));
    if (!rule) {
      lines.push(`${fact} (source unknown)`);
      return;
    }
    const premises = rule.premises.filter((p) => p !== negate(fact));
    if (fact !== rule.conclusion) premises.unshift(negate(rule.conclusion));
    for (const premise of premises) this.explain(premise, lines, seen);
    const method = fact === rule.conclusion ? "Modus Ponens" : "Modus Tollens";
    lines.push(`${fact} via ${method} on ${rule.name} (${rule})`);
  }
}
