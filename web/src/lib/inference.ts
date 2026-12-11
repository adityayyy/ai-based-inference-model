// A small inference demo: forward chaining derives every consequence,
// backward chaining proves one goal by working back through the rules.

export type Rule = { name: string; premises: string[]; conclusion: string };

export const FACTS = ["INTRUDER", "DOG_BARKS"];

export const TARGET = "CASE_CLOSED";

export const RULES: Rule[] = [
  { name: "R1", premises: ["INTRUDER"], conclusion: "ALARM_TRIGGERED" },
  { name: "R2", premises: ["DOG_BARKS"], conclusion: "ALARM_TRIGGERED" },
  { name: "R3", premises: ["ALARM_TRIGGERED"], conclusion: "LIGHTS_ON" },
  { name: "R4", premises: ["LIGHTS_ON", "INTRUDER"], conclusion: "POLICE_CALLED" },
  { name: "R5", premises: ["POLICE_CALLED"], conclusion: "CRIMINAL_CAUGHT" },
  { name: "R6", premises: ["CRIMINAL_CAUGHT"], conclusion: "CASE_CLOSED" },
];

export type FwdEvent = {
  kind: "derive" | "done";
  fact?: string;
  rule?: string;
  premises?: string[];
};

export function forwardTrace(): FwdEvent[] {
  const known = new Set<string>(FACTS);
  const fired = new Set<string>();
  const events: FwdEvent[] = [];
  let changed = true;

  while (changed) {
    changed = false;
    for (const r of RULES) {
      if (fired.has(r.name)) continue;
      if (r.premises.every((p) => known.has(p)) && !known.has(r.conclusion)) {
        known.add(r.conclusion);
        fired.add(r.name);
        events.push({ kind: "derive", fact: r.conclusion, rule: r.name, premises: r.premises });
        changed = true;
      }
    }
  }

  events.push({ kind: "done" });
  return events;
}

export type BwdEvent = {
  depth: number;
  kind: "goal" | "rule" | "fact" | "proven" | "fail";
  text: string;
  goal?: string;
  rule?: string;
  premises?: string[];
};

export function backwardTrace(goal: string = TARGET): BwdEvent[] {
  const events: BwdEvent[] = [];
  const facts = new Set<string>(FACTS);

  const prove = (g: string, depth: number): boolean => {
    events.push({ depth, kind: "goal", text: `prove ${g}`, goal: g });

    if (facts.has(g)) {
      events.push({ depth, kind: "fact", text: `${g} is a known fact`, goal: g });
      return true;
    }

    const candidates = RULES.filter((r) => r.conclusion === g);
    if (candidates.length === 0) {
      events.push({ depth, kind: "fail", text: `no rule proves ${g}`, goal: g });
      return false;
    }

    for (const r of candidates) {
      events.push({
        depth,
        kind: "rule",
        text: `${g} ← ${r.name}: need ${r.premises.join(" & ")}`,
        goal: g,
        rule: r.name,
        premises: r.premises,
      });

      let ok = true;
      for (const p of r.premises) {
        if (!prove(p, depth + 1)) {
          ok = false;
          break;
        }
      }

      if (ok) {
        events.push({
          depth,
          kind: "proven",
          text: `${g} proven via ${r.name}`,
          goal: g,
          rule: r.name,
        });
        return true;
      }
      events.push({ depth, kind: "fail", text: `${r.name} cannot prove ${g}`, goal: g, rule: r.name });
    }

    return false;
  };

  prove(goal, 0);
  return events;
}

// One card per beat of the reasoning, for the card player.
export type Card = {
  tag: string;
  title: string;
  meta: string;
  tone: "seed" | "rule" | "fact" | "proven" | "done";
};

export function forwardCards(): Card[] {
  const cards: Card[] = [
    { tag: "START", title: "FACTS", meta: FACTS.join(" · "), tone: "seed" },
  ];
  for (const e of forwardTrace()) {
    if (e.kind === "derive") {
      cards.push({
        tag: e.rule!,
        title: e.fact!,
        meta: `${e.premises!.join(" & ")} → ${e.fact}`,
        tone: "rule",
      });
    }
  }
  cards.push({ tag: "STOP", title: "FIXPOINT", meta: "no new facts follow", tone: "done" });
  return cards;
}

export function backwardCards(): Card[] {
  const cards: Card[] = [
    { tag: "GOAL", title: TARGET, meta: "what we want to prove", tone: "seed" },
  ];
  for (const e of backwardTrace()) {
    if (e.kind === "rule") {
      cards.push({
        tag: e.rule!,
        title: e.goal!,
        meta: `need ${e.premises!.join(" & ")}`,
        tone: "rule",
      });
    } else if (e.kind === "fact") {
      cards.push({ tag: "FACT", title: e.goal!, meta: "already known", tone: "fact" });
    } else if (e.kind === "proven") {
      cards.push({ tag: "∴", title: e.goal!, meta: `proven via ${e.rule}`, tone: "proven" });
    }
  }
  return cards;
}
