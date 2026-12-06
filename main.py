"""Command-line menu for the inference engine.

Run: python main.py
"""

from engine import InferenceEngine, KnowledgeBase, parse_rule


def show(kb, engine):
    """Print the current state of the knowledge base."""
    print("\nFacts (asserted):", ", ".join(sorted(kb.facts)) or "(none)")
    for rule in kb.rules:
        print(f"  {rule.name}: {rule}")
    print("Derived facts:")
    if not kb.derived:
        print("  (none)")
    for fact, rule_name in kb.derived.items():
        print(f"  {fact}  <- {rule_name}")
    for warning in engine.contradictions():
        print("  !", warning)


def demo_chain(kb):
    """Multi-step chain demo: A -> B -> C -> D."""
    kb.add_fact("A")
    for text in ("A -> B", "B -> C", "C -> D"):
        kb.add_rule(parse_rule(text))


def demo_tollens(kb):
    """Modus Tollens demo: A -> B with ~B gives ~A."""
    kb.add_fact("~B")
    kb.add_rule(parse_rule("A -> B"))


def handle(choice, kb, engine):
    """Run one menu choice. Returns False to quit."""
    if choice == "1":
        fact = input("Fact (prefix ~ for negation, e.g. A or ~B): ")
        try:
            print("Added." if kb.add_fact(fact) else "Fact already known.")
        except ValueError as exc:
            print(f"Bad fact: {exc}")
    elif choice == "2":
        text = input("Rule (e.g. A -> B or A & B -> C): ")
        try:
            rule = kb.add_rule(parse_rule(text))
            print(f"Added {rule.name}: {rule}")
        except ValueError as exc:
            print(f"Bad rule: {exc}")
    elif choice == "3":
        new = engine.run()
        print("New facts:", ", ".join(new) if new else "(nothing new)")
        if not kb.rules:
            print("No rules yet - add one with option 2.")
        for warning in engine.contradictions():
            print("!", warning)
    elif choice == "4":
        show(kb, engine)
    elif choice == "5":
        print("\n".join(engine.trace) if engine.trace else "(trace is empty - run inference first)")
    elif choice == "6":
        kb.reset()
        engine.reset()
        print("Knowledge base reset.")
    elif choice == "7":
        which = input("Demo 1 = chain A->B->C->D, 2 = Modus Tollens [1]: ").strip() or "1"
        if which not in ("1", "2"):
            print("Unknown demo.")
        else:
            kb.reset()
            engine.reset()
            (demo_chain if which == "1" else demo_tollens)(kb)
            print(f"Demo {which} loaded. Run inference with option 3.")
    elif choice == "8":
        query = input("Prove: ")
        ok, lines = engine.prove(query)
        print("PROVEN" if ok else "NOT PROVEN")
        for line in lines:
            print("  " + line)
    elif choice in ("0", "q"):
        return False
    else:
        print("Unknown option.")
    return True


def main():
    kb = KnowledgeBase()
    engine = InferenceEngine(kb)
    menu = """
AI Logical Reasoning (Modus Ponens / Modus Tollens)
1. Add fact
2. Add rule
3. Run inference
4. Show derived facts
5. Show inference trace
6. Reset
7. Load a built-in demo example
8. Prove a query
0. Quit
"""
    print(menu)
    while True:
        try:
            choice = input("Choice: ").strip().lower()
        except (EOFError, KeyboardInterrupt):
            print("\nBye.")
            return
        if not handle(choice, kb, engine):
            print("Bye.")
            return


if __name__ == "__main__":
    main()
