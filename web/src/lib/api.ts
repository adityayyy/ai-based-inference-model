export async function api(path: string, state?: KBState | null, body?: unknown) {
  const isGet = state == null && body === undefined;
  const res = await fetch(`/api${path}`, {
    method: isGet ? "GET" : "POST",
    headers: isGet ? {} : { "Content-Type": "application/json" },
    ...(isGet ? {} : { body: JSON.stringify({ state: state ?? null, ...(body as object) }) }),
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
