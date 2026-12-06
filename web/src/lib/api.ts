const BASE = typeof window === "undefined" ? "http://127.0.0.1:8765" : "";

export async function api(path: string, body?: unknown) {
  const res = await fetch(`${BASE}/api${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Request failed");
  }
  return res.json();
}

export type KBState = {
  facts: string[];
  rules: Array<{ name: string; text: string; premises: string[]; conclusion: string }>;
  derived: Array<{ fact: string; rule: string }>;
  steps: Array<{
    step: number;
    method: string;
    rule: string;
    rule_text: string;
    used: string[];
    derived: string;
  }>;
  contradictions: string[];
  notice: string;
};

export type ProveResult = {
  ok: boolean;
  lines: string[];
  query: string;
  state: KBState;
};
