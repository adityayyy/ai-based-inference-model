const $ = (sel) => document.querySelector(sel);
let lastSteps = 0;

function node(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

function pretty(text) {
  return String(text).replace(/->/g, "→").replace(/&/g, "∧");
}

function code(text, extra) {
  return node("code", extra, pretty(text));
}

function setError(el, msg) {
  el.textContent = msg || "";
  el.hidden = !msg;
}

function reveal(el, block) {
  if (matchMedia("(max-width: 720px)").matches) {
    el.scrollIntoView({ block: block || "start" });
  }
}

function hideProof() {
  $("#proof").hidden = true;
  $("#proof").replaceChildren();
}

function renderFacts(facts) {
  const list = $("#facts");
  list.replaceChildren();
  $("#factCount").textContent = String(facts.length);
  if (!facts.length) {
    list.append(node("li", "empty-line", "No facts yet."));
    return;
  }
  facts.forEach((f) => list.append(node("li", null, pretty(f))));
}

function renderRules(rules) {
  const list = $("#rules");
  list.replaceChildren();
  $("#ruleCount").textContent = String(rules.length);
  if (!rules.length) {
    list.append(node("li", "empty-line", "No rules yet."));
    return;
  }
  rules.forEach((r) => {
    const li = node("li", "rule-row");
    li.append(node("span", "tag", r.name));
    const formula = node("span", "formula");
    r.premises.forEach((p, i) => {
      if (i) formula.append(node("span", "join", " ∧ "));
      formula.append(code(p));
    });
    formula.append(node("span", "arrow", " → "));
    formula.append(code(r.conclusion));
    li.append(formula);
    list.append(li);
  });
}

function renderDerived(derived) {
  const list = $("#derived");
  list.replaceChildren();
  $("#derivedEmpty").hidden = derived.length > 0;
  $("#count").textContent = derived.length
    ? derived.length + (derived.length === 1 ? " conclusion" : " conclusions")
    : "";
  derived.forEach((d) => {
    const li = node("li");
    li.append(code(d.fact));
    li.append(node("span", "from", "from " + d.rule));
    list.append(li);
  });
}

function renderTrace(steps) {
  const trace = $("#trace");
  trace.replaceChildren();
  $("#traceEmpty").hidden = steps.length > 0;
  steps.forEach((st, i) => {
    const li = node("li", "step");
    if (i >= lastSteps) {
      li.classList.add("fresh");
      li.style.setProperty("--i", String(i - lastSteps));
    }
    li.append(node("span", "step__n", String(st.step)));
    const body = node("p");
    body.append(node("strong", null, st.method));
    body.append(node("span", null, " on "));
    body.append(node("span", "tag", st.rule));
    body.append(node("span", null, " ("));
    body.append(code(st.rule_text));
    body.append(node("span", null, ") using "));
    st.used.forEach((u, j) => {
      if (j) body.append(node("span", null, " & "));
      body.append(code(u));
    });
    body.append(node("span", null, " → derived "));
    body.append(code(st.derived, "derived-fact"));
    li.append(body);
    trace.append(li);
  });
  lastSteps = steps.length;
}

function renderAlert(contradictions) {
  const alert = $("#alert");
  alert.replaceChildren();
  alert.hidden = !contradictions.length;
  if (!contradictions.length) return;
  alert.append(node("strong", null, "Contradiction in the knowledge base"));
  const ul = node("ul");
  contradictions.forEach((c) => ul.append(node("li", null, c)));
  alert.append(ul);
}

function render(s) {
  renderFacts(s.facts);
  renderRules(s.rules);
  renderDerived(s.derived);
  renderTrace(s.steps);
  renderAlert(s.contradictions);
  $("#status").classList.toggle("status--warn", s.contradictions.length > 0);
  $("#status").textContent =
    s.notice ||
    (s.facts.length + " facts, " + s.rules.length + " rules, " + s.derived.length + " conclusions");
}

function showProof(res) {
  const box = $("#proof");
  box.hidden = false;
  box.replaceChildren();
  const verdict = node("p", "verdict " + (res.ok ? "verdict--yes" : "verdict--no"), res.ok ? "Proven" : "Not proven");
  box.append(verdict);
  const list = node("ol", "proof__list");
  res.lines.forEach((line, i) => {
    const last = i === res.lines.length - 1;
    list.append(node("li", "proof__line" + (last && res.ok ? " proof__line--end" : ""), pretty(line)));
  });
  box.append(list);
}

async function api(path, body) {
  const res = await fetch(path, body === undefined ? {} : {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) throw new Error(data.error || "The server rejected that request.");
  return data;
}

async function guard(action, target) {
  try {
    await action();
  } catch (err) {
    const message = err instanceof TypeError
      ? "Cannot reach the Python server. Start it with: python webui.py"
      : err.message;
    if (target) setError(target, message);
    else $("#status").textContent = message;
  }
}

$("#factForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#factInput");
  setError($("#factError"), "");
  guard(async () => {
    const state = await api("/api/add_fact", {fact: input.value});
    render(state);
    input.value = "";
    input.focus();
    hideProof();
  }, $("#factError"));
});

$("#ruleForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#ruleInput");
  setError($("#ruleError"), "");
  guard(async () => {
    const state = await api("/api/add_rule", {text: input.value});
    render(state);
    input.value = "";
    input.focus();
    hideProof();
  }, $("#ruleError"));
});

$("#runBtn").addEventListener("click", () => {
  hideProof();
  guard(async () => {
    render(await api("/api/run", {}));
    reveal($("#status").parentElement);
  }, null);
});

$("#resetBtn").addEventListener("click", () => {
  hideProof();
  guard(async () => render(await api("/api/reset", {})), null);
});

document.querySelectorAll("[data-demo]").forEach((btn) => {
  btn.addEventListener("click", () => {
    hideProof();
    guard(async () => {
      render(await api("/api/demo", {which: btn.dataset.demo}));
      reveal($("#status").parentElement);
    }, null);
  });
});

$("#proveForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const query = $("#proveInput").value.trim();
  if (!query) return;
  setError($("#proveError"), "");
  guard(async () => {
    const res = await api("/api/prove", {query});
    render(res.state);
    showProof(res);
    reveal($("#proof"), "center");
  }, $("#proveError"));
});

guard(async () => render(await api("/api/state")), null);

// Scroll-reveal for cards
(function(){
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if(entry.isIntersecting){
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },{threshold:.12});
  document.querySelectorAll('.reveal').forEach((el)=>observer.observe(el));
})();
