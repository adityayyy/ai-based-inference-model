"""One-command showcase of the reasoning engine: python demo.py

Prints every required test case plus the extra features, with the full trace,
so you can demo the project to your professor without typing anything.
"""

from engine import InferenceEngine, KnowledgeBase, parse_rule


def build(facts, rules):
    kb = KnowledgeBase()
    engine = InferenceEngine(kb)
    for fact in facts:
        kb.add_fact(fact)
    for text in rules:
        kb.add_rule(parse_rule(text))
    return kb, engine


def case(number, title, facts, rules, query=None):
    print("\n" + "=" * 62)
    print(f"CASE {number}: {title}")
    print(f"  facts: {sorted(facts) if facts else '(none)'}")
    print(f"  rules: {rules if rules else '(none)'}")
    kb, engine = build(facts, rules)
    new = engine.run()
    print(f"  derived: {new if new else '(nothing)'}")
    for line in engine.trace:
        print("    " + line)
    for warning in engine.contradictions():
        print("    ! " + warning)
    if query:
        ok, lines = engine.prove(query)
        print(f"  query '{query}': " + ("PROVEN" if ok else "NOT PROVEN"))
        for line in lines:
            print("      " + line)
    print("  stored conclusions:", kb.derived or "(none)")


def main():
    print("AI-Based Logical Reasoning Using Inference Rules")
    print("Modus Ponens:  P -> Q, P       therefore Q")
    print("Modus Tollens: P -> Q, ~Q      therefore ~P")

    case(1, "Valid Modus Ponens", ["A"], ["A -> B"], query="B")
    case(2, "Valid Modus Tollens", ["~B"], ["A -> B"], query="~A")
    case(3, "Missing premise (must infer nothing)", [], ["A -> B"])
    case(4, "Irrelevant premises (no false derivations)", ["X", "Y"], ["A -> B"])
    case(5, "Multi-step forward chain", ["A"], ["A -> B", "B -> C", "C -> D"], query="D")
    case(6, "Contradiction detection", ["A", "~B"], ["A -> B"])
    case(7, "Compound premise", ["A", "B"], ["A & B -> C"], query="C")
    case(8, "Compound premise Modus Tollens", ["B", "~C"], ["A & B -> C"])

    print("\n" + "=" * 62)
    print("All 8 cases ran. Test suite: python -m unittest -v")


if __name__ == "__main__":
    main()
