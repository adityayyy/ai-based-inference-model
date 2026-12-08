"""JSON API for the reasoning engine. Run: python webui.py

Serves only the JSON API; the Next.js frontend on port 3000 calls it.
"""

import argparse
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

from engine import InferenceEngine, KnowledgeBase, parse_rule

KB = KnowledgeBase()
ENGINE = InferenceEngine(KB)
NOTICE = ""


def reset():
    KB.reset()
    ENGINE.reset()


def load_demo(which):
    """Replace the knowledge base with one of the built-in examples."""
    reset()
    if which == "2":
        KB.add_fact("A")
        for text in ("A -> B", "B -> C", "C -> D"):
            KB.add_rule(parse_rule(text))
        return "Loaded the textbook chain: A with A -> B, B -> C, C -> D."
    if which == "3":
        KB.add_fact("~B")
        KB.add_rule(parse_rule("A -> B"))
        return "Loaded Modus Tollens: ~B with A -> B."
    if which == "4":
        for fact in ("all_premises_known", "conclusion_absent",
                     "negated_conclusion_known", "other_premises_known",
                     "already_known"):
            KB.add_fact(fact)
        for text in (
            "all_premises_known & conclusion_absent -> modus_ponens_fires",
            "modus_ponens_fires -> fact_derived",
            "fact_derived -> stored_once",
            "negated_conclusion_known & other_premises_known -> modus_tollens_fires",
            "modus_tollens_fires -> negated_premise_derived",
            "fact_derived & already_known -> duplicate_skipped",
        ):
            KB.add_rule(parse_rule(text))
        return "Loaded the system rules: the engine now reasons about its own inference."
    if which == "5":
        for fact in ("engine_hot", "~temp_normal", "pump_running"):
            KB.add_fact(fact)
        for text in (
            "engine_hot -> warning_light",
            "warning_light & pump_running -> overheating",
            "overheating -> ~drive_safe",
            "coolant_ok -> temp_normal",
            "temp_normal -> gauge_green",
            "~coolant_ok & overheating -> stop_now",
        ):
            KB.add_rule(parse_rule(text))
        return "Loaded fault diagnosis: a hot engine, a running pump and a bad temperature reading."
    if which == "6":
        for fact in ("team_available", "budget_approved", "~kickoff"):
            KB.add_fact(fact)
        for text in (
            "team_available & budget_approved -> project_starts",
            "project_starts -> deadline_set",
            "client_confirmed -> kickoff",
            "deadline_set & ~kickoff -> internal_only",
        ):
            KB.add_rule(parse_rule(text))
        return "Loaded project planning: team and budget are ready, but the client has not confirmed."
    KB.add_fact("RAIN")
    for text in ("RAIN -> WET_GROUND", "WET_GROUND -> SLIPPERY", "SLIPPERY -> ~SAFE_TO_RUN"):
        KB.add_rule(parse_rule(text))
    return "Loaded the starter knowledge base: RAIN, with three weather rules."


NOTICE = load_demo("1")


def snapshot():
    return {
        "facts": sorted(KB.facts),
        "rules": [
            {"name": r.name, "premises": r.premises, "conclusion": r.conclusion, "text": str(r)}
            for r in KB.rules
        ],
        "derived": [{"fact": f, "rule": r} for f, r in KB.derived.items()],
        "steps": ENGINE.steps,
        "contradictions": ENGINE.contradictions(),
        "notice": NOTICE,
    }


class Handler(BaseHTTPRequestHandler):
    server_version = "InferenceUI/1.1"

    def log_message(self, *args):
        pass  # keep the console clean

    def _reply(self, status, payload, content_type="application/json; charset=utf-8"):
        body = payload if isinstance(payload, bytes) else json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _body(self):
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        return json.loads(raw.decode("utf-8") or "{}")

    def do_GET(self):
        if self.path == "/api/state":
            self._reply(200, snapshot())
        elif self.path == "/api/health":
            self._reply(200, {"ok": True})
        else:
            self._reply(404, {"error": "Not found"})

    def do_POST(self):
        global NOTICE
        try:
            data = self._body()
            route = self.path
            if route == "/api/add_fact":
                NOTICE = (
                    f"{data['fact']} added."
                    if KB.add_fact(data.get("fact", ""))
                    else "That fact is already known."
                )
            elif route == "/api/add_rule":
                rule = KB.add_rule(parse_rule(data.get("text", "")))
                NOTICE = f"Added {rule.name}: {rule}."
            elif route == "/api/run":
                new = ENGINE.run()
                if len(new) == 1:
                    NOTICE = f"Derived {new[0]}."
                elif new:
                    NOTICE = f"Derived {len(new)} new conclusions."
                else:
                    NOTICE = "Nothing new followed from the current facts."
            elif route == "/api/reset":
                reset()
                NOTICE = "Knowledge base reset. Load an example to repopulate it."
            elif route == "/api/demo":
                NOTICE = load_demo(str(data.get("which", "1")))
            elif route == "/api/prove":
                ok, lines = ENGINE.prove(data.get("query", ""))
                self._reply(200, {"ok": ok, "lines": lines, "query": data.get("query", ""), "state": snapshot()})
                return
            else:
                self._reply(404, {"error": "Not found"})
                return
            self._reply(200, snapshot())
        except (ValueError, KeyError, TypeError) as exc:
            self._reply(400, {"error": str(exc)})
        except json.JSONDecodeError:
            self._reply(400, {"error": "Malformed request"})


def serve(port):
    for candidate in range(port, port + 10):
        try:
            httpd = HTTPServer(("127.0.0.1", candidate), Handler)
            break
        except OSError:
            continue
    else:
        raise SystemExit("No free port found on localhost.")
    url = f"http://127.0.0.1:{candidate}/"
    print(f"Inference Rules API running at {url}  (Ctrl+C to stop)")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="API for the inference engine")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    serve(args.port)
