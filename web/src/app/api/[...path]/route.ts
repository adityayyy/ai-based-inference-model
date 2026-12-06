// Stateless JSON API: every POST carries the current knowledge-base snapshot
// in `state` and gets the next one back. Mirrors webui.py's routes.

import { NextRequest } from "next/server";
import {
  loadDemo,
  resetSession,
  restore,
  snapshot,
  starterSession,
} from "@/lib/session";
import { parseRule } from "@/lib/engine";

export const dynamic = "force-dynamic";

const routeOf = (params: { path?: string[] }) => (params.path ?? []).join("/");

export async function GET(
  _req: NextRequest,
  { params }: { params: { path?: string[] } }
) {
  const route = routeOf(params);
  if (route === "health") return Response.json({ ok: true });
  if (route === "state") return Response.json(snapshot(starterSession()));
  return Response.json({ error: "Not found" }, { status: 404 });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { path?: string[] } }
) {
  const route = routeOf(params);
  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return Response.json({ error: "Malformed request" }, { status: 400 });
  }

  try {
    const session = data.state ? restore(data.state as never) : starterSession();
    switch (route) {
      case "add_fact": {
        const fact = String(data.fact ?? "");
        session.notice = session.kb.addFact(fact)
          ? `${fact} added.`
          : "That fact is already known.";
        break;
      }
      case "add_rule": {
        const rule = session.kb.addRule(parseRule(String(data.text ?? "")));
        session.notice = `Added ${rule.name}: ${rule}.`;
        break;
      }
      case "run": {
        const fresh = session.engine.run();
        session.notice =
          fresh.length === 1
            ? `Derived ${fresh[0]}.`
            : fresh.length
              ? `Derived ${fresh.length} new conclusions.`
              : "Nothing new followed from the current facts.";
        break;
      }
      case "reset": {
        resetSession(session);
        session.notice = "Knowledge base reset. Load an example to repopulate it.";
        break;
      }
      case "demo": {
        session.notice = loadDemo(session, String(data.which ?? "1"));
        break;
      }
      case "prove": {
        const query = String(data.query ?? "");
        const [ok, lines] = session.engine.prove(query);
        return Response.json({ ok, lines, query, state: snapshot(session) });
      }
      default:
        return Response.json({ error: "Not found" }, { status: 404 });
    }
    return Response.json(snapshot(session));
  } catch (e) {
    return Response.json({ error: (e as Error).message || "Bad request" }, { status: 400 });
  }
}
