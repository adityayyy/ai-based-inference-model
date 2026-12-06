"""Automated tests for the inference engine. Run: python -m unittest -v"""

import unittest

from engine import InferenceEngine, KnowledgeBase, negate, normalize_literal, parse_rule


class EngineTestCase(unittest.TestCase):
    def setUp(self):
        self.kb = KnowledgeBase()
        self.engine = InferenceEngine(self.kb)

    def load(self, facts=(), rules=()):
        for fact in facts:
            self.kb.add_fact(fact)
        for text in rules:
            self.kb.add_rule(parse_rule(text))
        return self.engine.run()

    # --- required test cases ---------------------------------------------

    def test_1_modus_ponens(self):
        new = self.load(facts=["A"], rules=["A -> B"])
        self.assertEqual(new, ["B"])
        self.assertIn("B", self.kb.derived)
        self.assertEqual(self.kb.derived["B"], "R1")
        self.assertIn("Modus Ponens", self.engine.trace[0])

    def test_2_modus_tollens(self):
        new = self.load(facts=["~B"], rules=["A -> B"])
        self.assertEqual(new, ["~A"])
        self.assertIn("Modus Tollens", self.engine.trace[0])

    def test_3_missing_premise(self):
        new = self.load(facts=[], rules=["A -> B"])
        self.assertEqual(new, [])
        self.assertEqual(self.kb.derived, {})
        self.assertEqual(self.engine.trace, [])

    def test_4_irrelevant_premises(self):
        new = self.load(facts=["X", "Y"], rules=["A -> B"])
        self.assertEqual(new, [])
        self.assertEqual(self.kb.known(), {"X", "Y"})

    def test_5_multi_step_chain(self):
        new = self.load(facts=["A"], rules=["A -> B", "B -> C", "C -> D"])
        self.assertEqual(new, ["B", "C", "D"])
        self.assertEqual(self.engine.trace[0],
                         "Step 1: Modus Ponens on R1 (A -> B) using fact A, derived B")
        self.assertEqual(self.engine.trace[-1],
                         "Step 3: Modus Ponens on R3 (C -> D) using fact C, derived D")
        self.assertEqual(len(self.engine.steps), 3)
        self.assertEqual(self.engine.steps[0]["rule_text"], "A -> B")
        self.assertEqual(self.engine.steps[-1]["derived"], "D")

    # --- extra behaviour --------------------------------------------------

    def test_duplicate_prevention(self):
        self.load(facts=["A"], rules=["A -> B"])
        self.engine.run()                                  # second pass derives nothing
        self.assertEqual(len(self.engine.trace), 1)
        self.assertEqual(self.kb.derived, {"B": "R1"})
        self.assertFalse(self.kb.add_fact("A"))            # same fact rejected

    def test_negate_and_normalize(self):
        self.assertEqual(negate("A"), "~A")
        self.assertEqual(negate("~A"), "A")
        self.assertEqual(normalize_literal(" a "), "A")
        for bad in ("", "~", "~~A", "A -> B"):
            with self.assertRaises(ValueError):
                normalize_literal(bad)

    def test_contradiction_detection(self):
        # MP gives B (clashes with ~B) and MT gives ~A (clashes with A).
        self.load(facts=["A", "~B"], rules=["A -> B"])
        self.assertEqual(self.kb.contradiction_pairs(), [("A", "~A"), ("B", "~B")])
        warnings = self.engine.contradictions()
        self.assertEqual(len(warnings), 2)
        self.assertIn("Contradiction: both A and ~A are known", warnings)

    def test_compound_premise_modus_ponens(self):
        new = self.load(facts=["A", "B"], rules=["A & B -> C"])
        self.assertEqual(new, ["C"])

    def test_compound_premise_needs_all(self):
        new = self.load(facts=["A"], rules=["A & B -> C"])
        self.assertEqual(new, [])

    def test_compound_premise_modus_tollens(self):
        new = self.load(facts=["B", "~C"], rules=["A & B -> C"])
        self.assertEqual(new, ["~A"])

    def test_query_proof_path(self):
        self.load(facts=["A"], rules=["A -> B", "B -> C"])
        ok, lines = self.engine.prove("C")
        self.assertTrue(ok)
        self.assertEqual(lines, [
            "A given as fact",
            "B via Modus Ponens on R1 (A -> B)",
            "C via Modus Ponens on R2 (B -> C)",
        ])

    def test_query_not_proven(self):
        self.load(facts=["A"], rules=["A -> B"])
        ok, lines = self.engine.prove("Z")
        self.assertFalse(ok)
        self.assertIn("cannot be proven", lines[0])

    def test_query_modus_tollens_path(self):
        self.load(facts=["~B"], rules=["A -> B"])
        ok, lines = self.engine.prove("~A")
        self.assertTrue(ok)
        self.assertEqual(lines, ["~B given as fact", "~A via Modus Tollens on R1 (A -> B)"])

    def test_reset(self):
        self.load(facts=["A"], rules=["A -> B"])
        self.kb.reset()
        self.engine.reset()
        self.assertEqual(self.kb.known(), set())
        self.assertEqual(self.engine.trace, [])
        self.assertEqual(self.kb.rules, [])

    def test_bad_rule_rejected(self):
        for text in ("A B", "-> B", "A ->", "A -> B -> C"):
            with self.assertRaises(ValueError):
                parse_rule(text)


if __name__ == "__main__":
    unittest.main()
