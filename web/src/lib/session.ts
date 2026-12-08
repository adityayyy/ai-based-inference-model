// Stateless session handling: the client sends the whole knowledge-base
// snapshot with every request, and each request rebuilds the engine from it.
// This is what lets the app run on serverless hosts without shared memory.

import { InferenceEngine, KnowledgeBase, parseRule, Rule } from "./engine";
import type { KBState } from "./api";

export type Session = {
  kb: KnowledgeBase;
  engine: InferenceEngine;
  notice: string;
};

export function createSession(): Session {
  const kb = new KnowledgeBase();
  return { kb, engine: new InferenceEngine(kb), notice: "" };
}

export function snapshot(session: Session): KBState {
  const { kb, engine, notice } = session;
  return {
    facts: Array.from(kb.facts).sort(),
    rules: kb.rules.map((r) => ({
      name: r.name as string,
      premises: r.premises,
      conclusion: r.conclusion,
      text: String(r),
    })),
    derived: Array.from(kb.derived.entries()).map(([fact, rule]) => ({ fact, rule })),
    steps: engine.steps,
    contradictions: engine.contradictions(),
    notice,
  };
}

export function restore(state: KBState): Session {
  const session = createSession();
  const { kb, engine } = session;
  for (const fact of state.facts ?? []) kb.addFact(fact);
  for (const r of state.rules ?? []) {
    kb.addRule(new Rule(r.premises, r.conclusion, r.name));
  }
  for (const d of state.derived ?? []) kb.derived.set(d.fact, d.rule);
  engine.steps = state.steps ?? [];
  engine.step = engine.steps.length;
  session.notice = state.notice ?? "";
  return session;
}

export function resetSession(session: Session) {
  session.kb.reset();
  session.engine.reset();
}

export function loadDemo(session: Session, which: string): string {
  resetSession(session);
  const { kb } = session;
  if (which === "2") {
    kb.addFact("A");
    for (const text of ["A -> B", "B -> C", "C -> D"]) kb.addRule(parseRule(text));
    return "Loaded the textbook chain: A with A -> B, B -> C, C -> D.";
  }
  if (which === "3") {
    kb.addFact("~B");
    kb.addRule(parseRule("A -> B"));
    return "Loaded Modus Tollens: ~B with A -> B.";
  }
  if (which === "4") {
    for (const fact of [
      "all_premises_known",
      "conclusion_absent",
      "negated_conclusion_known",
      "other_premises_known",
      "already_known",
    ]) {
      kb.addFact(fact);
    }
    for (const text of [
      "all_premises_known & conclusion_absent -> modus_ponens_fires",
      "modus_ponens_fires -> fact_derived",
      "fact_derived -> stored_once",
      "negated_conclusion_known & other_premises_known -> modus_tollens_fires",
      "modus_tollens_fires -> negated_premise_derived",
      "fact_derived & already_known -> duplicate_skipped",
    ]) {
      kb.addRule(parseRule(text));
    }
    return "Loaded the system rules: the engine now reasons about its own inference.";
  }
  if (which === "5") {
    for (const fact of ["engine_hot", "~temp_normal", "pump_running"]) kb.addFact(fact);
    for (const text of [
      "engine_hot -> warning_light",
      "warning_light & pump_running -> overheating",
      "overheating -> ~drive_safe",
      "coolant_ok -> temp_normal",
      "temp_normal -> gauge_green",
      "~coolant_ok & overheating -> stop_now",
    ]) {
      kb.addRule(parseRule(text));
    }
    return "Loaded fault diagnosis: a hot engine, a running pump and a bad temperature reading.";
  }
  if (which === "6") {
    for (const fact of ["team_available", "budget_approved", "~kickoff"]) kb.addFact(fact);
    for (const text of [
      "team_available & budget_approved -> project_starts",
      "project_starts -> deadline_set",
      "client_confirmed -> kickoff",
      "deadline_set & ~kickoff -> internal_only",
    ]) {
      kb.addRule(parseRule(text));
    }
    return "Loaded project planning: team and budget are ready, but the client has not confirmed.";
  }
  kb.addFact("RAIN");
  for (const text of [
    "RAIN -> WET_GROUND",
    "WET_GROUND -> SLIPPERY",
    "SLIPPERY -> ~SAFE_TO_RUN",
  ]) {
    kb.addRule(parseRule(text));
  }
  return "Loaded the starter knowledge base: RAIN, with three weather rules.";
}

export function starterSession(): Session {
  const session = createSession();
  session.notice = loadDemo(session, "1");
  return session;
}
