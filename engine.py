"""Reasoning engine: forward chaining with Modus Ponens and Modus Tollens.

Literals are plain strings. Negation is the "~" prefix, toggled by negate().
Atoms are uppercased so "a" and "A" are the same fact.
"""

import re

NEG = "~"


def negate(literal):
    """Toggle a literal: 'A' -> '~A', '~A' -> 'A'."""
    literal = normalize_literal(literal)
    return literal[1:] if literal.startswith(NEG) else NEG + literal


def normalize_literal(text):
    """Validate and canonicalise one literal. Raises ValueError on bad input."""
    text = "".join(str(text).split()).upper()
    if not text:
        raise ValueError("empty literal")
    atom = text[1:] if text.startswith(NEG) else text
    if not atom:
        raise ValueError(f"invalid literal: {text!r}")
    if atom.startswith(NEG):
        raise ValueError(f"nested negation not supported: {text!r}")
    if any(c in atom for c in "&>,->"):
        raise ValueError(f"invalid literal: {text!r}")
    return text


def parse_rule(text, name=None):
    """Build a Rule from text such as 'A & B -> C' or 'A, B -> C'."""
    if "->" not in text:
        raise ValueError("rule must look like 'A -> B' or 'A & B -> C'")
    left, right = text.split("->", 1)
    if "->" in right:
        raise ValueError("rule must contain exactly one '->'")
    premises = [p for p in re.split(r"[&,]", left) if p.strip()]
    if not premises:
        raise ValueError("rule needs at least one premise on the left of '->'")
    return Rule(premises, right, name)


class Rule:
    """An if-then rule with one or more premises: P1 & P2 & ... -> Q."""

    def __init__(self, premises, conclusion, name=None):
        if isinstance(premises, str):
            premises = [premises]
        self.premises = [normalize_literal(p) for p in premises]
        if not self.premises:
            raise ValueError("a rule needs at least one premise")
        self.conclusion = normalize_literal(conclusion)
        self.name = name

    def __str__(self):
        return f"{' & '.join(self.premises)} -> {self.conclusion}"

    def __repr__(self):
        return f"Rule({self.name!r}, {str(self)!r})"


class KnowledgeBase:
    """Asserted facts plus rules. Derived facts are tracked separately."""

    def __init__(self):
        self.facts = set()          # facts the user asserted
        self.rules = []             # list of Rule, in insertion order
        self.derived = {}           # derived fact -> name of the rule that produced it

    def add_fact(self, fact):
        """Assert a fact. Returns False if it was already known."""
        fact = normalize_literal(fact)
        if fact in self.facts:
            return False
        self.facts.add(fact)
        return True

    def add_rule(self, rule):
        """Add a Rule (auto-named R1, R2, ... when unnamed). Returns the rule."""
        if isinstance(rule, str):
            rule = parse_rule(rule)
        if rule.name is None:
            rule.name = f"R{len(self.rules) + 1}"
        self.rules.append(rule)
        return rule

    def known(self):
        """Every fact that is currently true: asserted plus derived."""
        return self.facts | set(self.derived)

    def contradiction_pairs(self):
        """Return sorted (X, ~X) pairs where both sides are known."""
        known = self.known()
        return sorted({tuple(sorted((f, negate(f)))) for f in known if negate(f) in known})

    def reset(self):
        self.facts.clear()
        self.rules.clear()
        self.derived.clear()


class InferenceEngine:
    """Forward-chaining engine over a KnowledgeBase."""

    def __init__(self, kb):
        self.kb = kb
        self.trace = []   # human-readable lines, used by the CLI
        self.steps = []   # same information structured, used by the web UI
        self._step = 0

    # -- public API ---------------------------------------------------------

    def run(self):
        """Fire rules until nothing new is derived. Returns list of new facts in order."""
        new_facts = []
        changed = True
        while changed:
            changed = False
            for rule in list(self.kb.rules):
                if self._modus_ponens(rule, new_facts):
                    changed = True
                if self._modus_tollens(rule, new_facts):
                    changed = True
        return new_facts

    def contradictions(self):
        """Warnings for every X / ~X pair currently known."""
        return [
            f"Contradiction: both {a} and {negate(a)} are known"
            for a, _ in self.kb.contradiction_pairs()
        ]

    def prove(self, query):
        """Return (True, proof lines) if query follows, else (False, [reason])."""
        try:
            query = normalize_literal(query)
        except ValueError as exc:
            return False, [f"Bad query: {exc}"]
        if query not in self.kb.known():
            return False, [f"{query} cannot be proven from the current knowledge base."]
        lines = []
        self._explain(query, lines, set())
        return True, lines

    def reset(self):
        """Clear the trace (call together with KnowledgeBase.reset)."""
        self.trace.clear()
        self.steps.clear()
        self._step = 0

    # -- inference rules ----------------------------------------------------

    def _modus_ponens(self, rule, new_facts):
        known = self.kb.known()
        if not all(p in known for p in rule.premises):
            return False
        if rule.conclusion in known:          # duplicate prevention
            return False
        self._record(rule.conclusion, rule, "Modus Ponens", list(rule.premises), new_facts)
        return True

    def _modus_tollens(self, rule, new_facts):
        known = self.kb.known()
        if negate(rule.conclusion) not in known:
            return False
        derived_any = False
        for premise in rule.premises:
            others = [p for p in rule.premises if p != premise]
            if not all(o in known for o in others):
                continue
            target = negate(premise)
            if target in known:               # duplicate prevention
                continue
            self._record(
                target, rule, "Modus Tollens",
                [negate(rule.conclusion)] + others, new_facts,
            )
            known.add(target)
            derived_any = True
        return derived_any

    def _record(self, fact, rule, method, used, new_facts):
        self.kb.derived[fact] = rule.name
        new_facts.append(fact)
        self._step += 1
        used_text = ("fact " if len(used) == 1 else "facts ") + " & ".join(used)
        self.trace.append(
            f"Step {self._step}: {method} on {rule.name} ({rule}) using {used_text}, derived {fact}"
        )
        self.steps.append({
            "step": self._step,
            "method": method,
            "rule": rule.name,
            "rule_text": str(rule),
            "used": list(used),
            "derived": fact,
        })

    # -- proof explanation --------------------------------------------------

    def _explain(self, fact, lines, seen):
        if fact in seen:
            return
        seen.add(fact)
        if fact in self.kb.facts:
            lines.append(f"{fact} given as fact")
            return
        rule = next((r for r in self.kb.rules if r.name == self.kb.derived.get(fact)), None)
        if rule is None:
            lines.append(f"{fact} (source unknown)")
            return
        premises = [p for p in rule.premises if p != negate(fact)]
        if fact != rule.conclusion:
            premises.insert(0, negate(rule.conclusion))
        for premise in premises:
            self._explain(premise, lines, seen)
        method = "Modus Ponens" if fact == rule.conclusion else "Modus Tollens"
        lines.append(f"{fact} via {method} on {rule.name} ({rule})")
