// Genera tecnica/<id>.html: librería isométrica (lib.js) + módulo del ejercicio (<id>.js) + reproductor (runtime.js).
// Uso: node tecnica/gen.mjs vuelo-lateral [otro-id ...]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), "utf8");
const lib = read("lib.js");
const runtime = read("runtime.js");
const head = read("head.html");
const txCss = read("tx.css");
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

for (const id of process.argv.slice(2)) {
  const ex = read(`${id}.js`);
  const exMod = `const X = (() => {\n${ex}\n})();`;
  const { k, X } = new Function(`${lib}\n${exMod}\nreturn { k, X };`)();
  const P = X.projection();
  const N = 40;
  const D = {
    count: N,
    timing: X.TIMING,
    phases: X.PHASES,
    act: X.ACT,
    muscles: X.MUSCLES,
    metric: Array.from({ length: N }, (_, i) => X.metric(i / (N - 1))),
  };
  const svg = k.figureSvg({ width: X.W, height: X.H, label: X.LABEL, body: X.back(P) + `<g id="tx-fig">${X.frame(0, P)}</g>` });
  const plate = k.plateHtml({ fig: X.FIG, title: X.TITLE, hint: "Tocá para pausar · arrastrá para mover", keys: X.KEYS, caption: X.CAPTION, body: `<div class="tx-stage" tabindex="0">${svg}</div>` });
  const steps = `<div class="tx-steps">${X.TIMING.map((p, i) => `<button class="tx-step" data-phase="${p.key}"><span class="tx-num">${i + 1}</span>${esc(X.PHASES[p.key].name)}</button>`).join("")}</div>`;
  const panel = `<div class="tx-panel" aria-live="polite"><div class="tx-row"><span class="tx-tag">Mirá</span><p data-look></p></div><div class="tx-row tx-warn"><span class="tx-tag">Evitá</span><p data-avoid></p></div></div>`;
  const bars = `<div class="tx-mus"><div class="tx-mus-head"><span class="tx-tag">Músculos</span><span class="tx-note">estimado, según estudios de EMG</span></div>${X.MUSCLES.map((m) => `<div class="tx-bar" data-m="${m}"><span>${esc(X.BARS[m])}</span><i><b></b></i></div>`).join("")}</div>`;
  const css = txCss.replace("/*MUSCLES*/", X.MUSCLES.map((m) => `.tx-stage [data-m="${m}"]{opacity:var(--m-${m},0)}`).join("\n"));
  const html =
    head.replace(/<title>.*?<\/title>/, `<title>${esc(X.FIG + " " + X.TITLE.toLowerCase())} — técnica</title>`) +
    `<body class="iso" data-theme="light"><main class="iso-page">${plate}${steps}${panel}${bars}<style>${css}</style></main>` +
    `<script type="module">\n${lib}\n${exMod}\nconst P = X.projection();\nconst D = ${JSON.stringify(D)};\n${runtime}</script></body></html>`;
  const out = join(here, "..", "public", "tecnica", `${id}.html`);
  writeFileSync(out, html);
  console.log(out, html.length);
}
