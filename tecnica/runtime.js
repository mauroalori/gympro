const stage = document.querySelector(".tx-stage");
const svgEl = stage.querySelector("svg");
const fig = document.getElementById("tx-fig");
const readout = document.querySelector("[data-readout]");
const look = document.querySelector("[data-look]");
const avoid = document.querySelector("[data-avoid]");
const chips = [...document.querySelectorAll(".tx-step")];
const barEls = Object.fromEntries([...document.querySelectorAll(".tx-bar")].map((e) => [e.dataset.m, e.querySelector("b")]));
const N = D.count;
const total = D.timing.reduce((s, p) => s + p.dur, 0);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const cache = new Array(N);
const NS = "http://www.w3.org/2000/svg";
const node = (html) => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; return g; };
cache[0] = node(fig.innerHTML);
fig.replaceChildren(cache[0]);
const order = [N - 1, ...Array.from({ length: N }, (_, i) => i).filter((i) => i > 0 && i < N - 1).sort((a, b) => (a % 4) - (b % 4) || a - b)];
const build = (i) => (cache[i] ??= node(X.frame(i / (N - 1), P)));
const nearest = (i) => { for (let d = 0; d < N; d++) { if (cache[i - d]) return i - d; if (cache[i + d]) return i + d; } return 0; };
(function warm() { const t = performance.now(); while (order.length && performance.now() - t < 12) build(order.shift()); if (order.length) setTimeout(warm, 0); })();

function at(time) {
  let t = ((time % total) + total) % total;
  for (let n = 0; n < D.timing.length; n++) {
    const p = D.timing[n];
    if (t <= p.dur) {
      const x = t / p.dur;
      return { u: p.hold ? p.u : p.from + (p.to - p.from) * ease(x), key: p.key, n, x };
    }
    t -= p.dur;
  }
  return { u: 0, key: D.timing[0].key, n: 0, x: 0 };
}
const startOf = (n) => D.timing.slice(0, n).reduce((s, p) => s + p.dur, 0);
const indexOf = (key) => D.timing.findIndex((p) => p.key === key);
function activation(s) {
  const cur = D.act[s.key];
  const prev = D.act[D.timing[(s.n - 1 + D.timing.length) % D.timing.length].key];
  const w = Math.min(1, s.x / 0.3);
  const out = {};
  for (const m of D.muscles) out[m] = prev[m] + (cur[m] - prev[m]) * (w * w * (3 - 2 * w));
  return out;
}

let clock = 0, last = 0, playing = true, frame = 0, shown = -1, phase = "", visible = true, idle = 0, lastAct = "";
function show(s) {
  const i = Math.max(0, Math.min(N - 1, Math.round(s.u * (N - 1))));
  const j = playing ? nearest(i) : (build(i), i);
  if (j !== shown) { fig.replaceChildren(cache[j]); shown = j; }
  if (s.key !== phase) {
    phase = s.key;
    const p = D.phases[s.key];
    look.textContent = p.look;
    avoid.textContent = p.avoid;
    chips.forEach((c) => c.toggleAttribute("data-on", c.dataset.phase === s.key));
  }
  const act = activation(s);
  const sig = D.muscles.map((m) => act[m].toFixed(2)).join();
  if (sig !== lastAct) {
    lastAct = sig;
    for (const m of D.muscles) {
      svgEl.style.setProperty("--m-" + m, (0.12 + act[m] * 0.78).toFixed(3) * (act[m] > 0.04 ? 1 : 0));
      barEls[m].style.width = Math.round(act[m] * 100) + "%";
    }
  }
  readout.textContent = D.phases[s.key].name + (D.metric[i] ? " · " + D.metric[i] : "") + (playing ? "" : " · pausa");
}
function tick(now) {
  if (!last) last = now;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing) clock += dt;
  show(at(clock));
  frame = playing && visible ? requestAnimationFrame(tick) : 0;
}
function run() { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } }
function pause() { playing = false; clearTimeout(idle); idle = setTimeout(() => { playing = true; run(); }, 12000); show(at(clock)); }
function play() { playing = true; clearTimeout(idle); run(); }
// Arrastrar: izquierda = inicio del gesto, derecha = final. Se mueve por las fases de ida.
const up = D.timing.map((p, n) => ({ p, n })).filter(({ p }) => !p.hold && p.to > p.from);
function clockForU(u) {
  for (const { p, n } of up) if (u >= p.from - 1e-6 && u <= p.to + 1e-6) {
    let x = (u - p.from) / (p.to - p.from);
    // invertir la curva de ease aproximadamente
    let lo = 0, hi = 1; for (let it = 0; it < 18; it++) { const m = (lo + hi) / 2; ease(m) < x ? (lo = m) : (hi = m); } x = (lo + hi) / 2;
    return startOf(n) + x * p.dur;
  }
  return 0;
}
let drag = null;
stage.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, moved: false, u: at(clock).u }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = (e.clientX - drag.x) / stage.clientWidth;
  if (Math.abs(dx) > 0.01) drag.moved = true;
  if (!drag.moved) return;
  playing = false; clearTimeout(idle);
  clock = clockForU(Math.max(0, Math.min(1, drag.u + dx * 1.6)));
  show(at(clock));
});
stage.addEventListener("pointerup", () => { if (!drag) return; const moved = drag.moved; drag = null; if (moved) pause(); else (playing ? pause() : play()); });
stage.addEventListener("pointercancel", () => { drag = null; });
stage.addEventListener("keydown", (e) => {
  if (e.key === " ") { e.preventDefault(); playing ? pause() : play(); }
  const i = chips.findIndex((c) => c.dataset.phase === phase);
  if (e.key === "ArrowRight") { e.preventDefault(); chips[(i + 1) % chips.length].click(); }
  if (e.key === "ArrowLeft") { e.preventDefault(); chips[(i - 1 + chips.length) % chips.length].click(); }
});
chips.forEach((c) => c.addEventListener("click", () => { const n = indexOf(c.dataset.phase); clock = startOf(n) + D.timing[n].dur * (D.timing[n].hold ? 0.5 : 0.6); pause(); }));
new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) run(); }).observe(stage);
document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible) run(); });
window.__tx = { at, get clock() { return clock; }, set clock(v) { clock = v; }, pause, play, bench: (n) => { const t = performance.now(); for (let i = 0; i < n; i++) X.frame(i / n, P); return (performance.now() - t) / n; } };
show(at(0));
run();
