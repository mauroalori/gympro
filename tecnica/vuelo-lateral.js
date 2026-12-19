// Vuelo lateral con mancuernas, de pie. Suben los dos brazos.
// Unidades cm. x = hacia donde mira el atleta, z = arriba; su derecha queda en -y. Vista de atrás y a la derecha.
// Técnica: rodillas sueltas, torso apenas inclinado desde la cadera, abducción en el plano escapular (~30° por
// delante del plano frontal) hasta ~90°, codo levemente flexionado que guía, sin rotación interna (pulgar abajo)
// ni elevación escapular. Bajada controlada.
// Músculos (cualitativo): deltoides medio el más activo, anterior moderado, posterior menor (Botton 2013,
// Campos 2020); el trapecio superior sube cerca de 90° y cuando se encogen los hombros (Reinold 2004 para el
// supraespinoso, que acompaña el inicio y no se ve en el maniquí). Concéntrica > excéntrica.

const { add, sub, mul, unit, rad, deg, lerp, smooth } = B;
const SEG = B.segments();
const W = 640;
const H = 440;
const AZ = -146;
const EL = 20;

const MAT = { x: -42, y: -48, w: 84, d: 96, r: 3 };
const LEAN = rad(8);
const A = [Math.sin(LEAN), 0, Math.cos(LEAN)];
const F = [Math.cos(LEAN), 0, -Math.sin(LEAN)];
const R = B.cross(F, A); // [0,-1,0]: la derecha
const T = SEG.trunk;

// Piernas: pies al ancho de la cadera, rodillas apenas flexionadas.
const ANKLE = { R: [-2, -(SEG.hipHalf + 2.5), SEG.ankleH], L: [-2, SEG.hipHalf + 2.5, SEG.ankleH] };
const HIP_C = [-1, 0, SEG.ankleH + SEG.shank + SEG.thigh - 2.2];
const HIP = { R: add(HIP_C, mul(R, SEG.hipHalf)), L: add(HIP_C, mul(R, -SEG.hipHalf)) };
const KNEE = { R: B.joint2(HIP.R, ANKLE.R, SEG.thigh, SEG.shank, [1, 0, 0]), L: B.joint2(HIP.L, ANKLE.L, SEG.thigh, SEG.shank, [1, 0, 0]) };
const SH_C = add(HIP_C, mul(A, T));
const NECK = add(SH_C, mul(A, 6));
const HEAD = add(NECK, mul(unit([0.12, 0, 1]), 15));
const sides = { R: 1, L: -1 };

const PLANE = rad(30); // plano escapular
const BEND = rad(16); // codo apenas doblado
const TH0 = rad(10);
const TH1 = rad(88);

function armAt(side, u) {
  const sg = sides[side];
  const th = lerp(TH0, TH1, u);
  // ritmo escapulohumeral: el hombro sube y se abre un poquito al final, sin encogerse
  const lift = smooth(u) * 1.2;
  const sh = add(add(SH_C, mul(R, sg * SEG.shoulderHalf)), add(mul(F, 1.2), [0, 0, lift - 1.5]));
  const lat = add(mul(R, sg * Math.cos(PLANE)), [Math.sin(PLANE), 0, 0]);
  const d = unit(add(mul([0, 0, -1], Math.cos(th)), mul(lat, Math.sin(th))));
  const elbow = add(sh, mul(d, SEG.upperArm));
  const fwd = unit(sub([1, 0, 0], mul(d, B.dot([1, 0, 0], d))));
  const fd = unit(add(mul(d, Math.cos(BEND)), mul(fwd, Math.sin(BEND))));
  const wrist = add(elbow, mul(fd, SEG.forearm));
  const grip = add(wrist, mul(fd, 5.5));
  return { th, sh, elbow, wrist, grip };
}
const poseAt = (u) => ({ R: armAt("R", u), L: armAt("L", u), abd: deg(lerp(TH0, TH1, u)) });

function projection() {
  const top = poseAt(1);
  const pts = [...k.boxCorners(MAT, -2.5, 0), add(HEAD, [0, 0, 11]), add(top.R.grip, [0, -10, 8]), add(top.L.grip, [0, 10, 8]), add(poseAt(0).R.grip, [0, -10, -6])];
  return k.fitProjection(pts, W, H, { pad: 16, azimuth: AZ, elevation: EL });
}

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);

function back(P) {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: -20, y: -26, w: 34, d: 52, r: 10 }, 0, 0.1, P)}"/>`);
  out.push(S(k.slabOf(MAT, -2.5, 2.5, P, 3, 0.6), { tone: "lo" }));
  for (const y of [MAT.y + 32, MAT.y + 64]) out.push(L(k.lineOnTop([MAT.x, y], [MAT.x + MAT.w, y], 0, P), { tone: "faint" }));
  out.push(L(k.lineOnTop([MAT.x + 42, MAT.y], [MAT.x + 42, MAT.y + MAT.d], 0, P), { tone: "faint" }));
  return out.join("");
}

// Mancuerna liviana con el mango hacia adelante (x).
function dumbbell(c, P) {
  const Fd = G.frameOf(c, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const h = 5.6;
  const items = [];
  const d0 = k.depthOf(c, P);
  for (const sign of [-1, 1]) {
    const near = k.depthOf(add(c, [sign, 0, 0]), P) > d0;
    const bias = near ? 40 : -40;
    const s0 = sign * h, sC = s0 + sign * 1.2, sP = sC + sign * 3.4, sN = sP + sign * 1.3;
    const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const parts = [
      [lo(s0, sC), 2.4, "mid"],
      [lo(sC, sP), 6.6, "mid", true],
      [lo(sP, sN), 2.6, "lo"],
    ];
    parts.forEach(([[a, b], r, tone, face], i) => {
      const inner = face ? L(G.circleOf(Fd, sign > 0 ? b : a, r - 1.8, P), { tone: "faint" }) : undefined;
      items.push({ d: d0 + bias + (near ? i : -i) * 0.1, svg: S(G.disc(a, b, r, Fd, P, { bevel: 0.5 }), { tone, inner }) });
    });
  }
  items.push({ d: d0 - 0.5, svg: S(G.disc(-h, h, 1.5, Fd, P), { tone: "mid", inner: L(G.ribsOf(Fd, -h + 1, h - 1, 1.5, 16, P, { least: 0.25 }), { tone: "lo" }) }) });
  return items;
}

const MUSCLES = ["deltM", "deltA", "deltP", "trapU"];
const BARS = { deltM: "Deltoides lateral", deltA: "Deltoides anterior", deltP: "Deltoides posterior", trapU: "Trapecio superior (que no mande)" };

function joints(u) {
  const p = poseAt(u);
  const foot = (an) => ({ heel: add(an, [-4, 0, -4.4]), toe: add(an, [SEG.footLen - 6, an[1] > 0 ? 2 : -2, -4.4]) });
  const fR = foot(ANKLE.R), fL = foot(ANKLE.L);
  return {
    hipC: HIP_C, a: A, f: F, T,
    sh: { R: p.R.sh, L: p.L.sh },
    el: { R: p.R.elbow, L: p.L.elbow },
    wr: { R: p.R.wrist, L: p.L.wrist },
    hand: { R: { c: p.R.grip, dir: [1, 0, 0] }, L: { c: p.L.grip, dir: [1, 0, 0] } },
    armFront: { R: [1, 0, 0], L: [1, 0, 0] },
    hip: HIP, kn: KNEE, an: ANKLE,
    heel: { R: fR.heel, L: fL.heel },
    toe: { R: fR.toe, L: fL.toe },
    neck: NECK, head: HEAD,
    scap: { R: 0.35, L: 0.35 },
    lit: ["scapR", "scapL"],
    muscles: { deltM: ["R", "L"], deltA: ["R", "L"], deltP: ["R", "L"], trapU: ["R", "L"] },
  };
}

let BODY = null;
let TRACK = null;
function frame(u, P) {
  BODY ??= B.makeBody(P);
  const items = BODY.draw(joints(u));
  const p = poseAt(u);
  for (const side of ["R", "L"]) {
    const lay = side === "R" ? 1 : -1;
    for (const it of dumbbell(p[side].grip, P)) items.push({ ...it, lay });
  }
  if (!TRACK) {
    const pts = Array.from({ length: 13 }, (_, i) => poseAt(i / 12).R.grip).map((q) => k.iso(q, P));
    TRACK = `<g class="tx-track">${k.wireSvg(pts[0], pts[pts.length - 1], { via: pts.slice(1, -1), tone: "mid", dotted: true, size: 1.1 })}</g>`;
  }
  items.push({ d: 0, lay: 1.5, svg: TRACK });
  return B.sortJoin(items);
}

const metric = (u) => `brazo ${Math.round(poseAt(u).abd)}°`;

const FIG = "Vuelo";
const TITLE = "Lateral con mancuernas";
const LABEL = "Maniquí de pie visto desde atrás y un poco de costado, haciendo vuelo lateral con mancuernas: los brazos suben abiertos y un poco hacia adelante hasta la altura de los hombros, con el codo apenas doblado. Las escápulas, resaltadas, quedan abajo; las zonas rojas muestran los músculos que trabajan en cada fase.";
const KEYS = [
  { mark: "lit", label: "Escápulas: abajo, sin encoger" },
  { mark: "dotted", label: "Camino de la mano" },
];
const CAPTION = "De pie, rodillas sueltas, torso apenas inclinado. Los brazos suben un poco adelante del costado (unos 30°), con el codo apenas doblado guiando, hasta la altura del hombro. Subida en 1 s, bajada en 2–3 s. Con el hombro derecho en recuperación: peso liviano y sin dolor.";

const TIMING = [
  { key: "abajo", hold: true, u: 0, dur: 0.8 },
  { key: "subida", from: 0, to: 1, dur: 1.2 },
  { key: "arriba", hold: true, u: 1, dur: 0.7 },
  { key: "bajada", from: 1, to: 0, dur: 2.4 },
];
const PHASES = {
  abajo: { name: "Abajo", look: "Mancuernas al costado, apenas adelante de los muslos. Codos un poco doblados, hombros bajos y lejos de las orejas. Inclinate apenas desde la cadera.", avoid: "Arrancar con un envión de cadera o de rodillas." },
  subida: { name: "Subida", look: "Abrí los brazos un poco hacia adelante, no en cruz. El codo guía: llega primero y queda apenas por encima de la mano.", avoid: "Encoger los hombros o girar el pulgar hacia abajo: cierra el espacio del hombro (cuidá el derecho)." },
  arriba: { name: "Arriba", look: "Brazos a la altura del hombro, no más. Pausa corta con el hombro de costado bien tenso.", avoid: "Pasar la línea del hombro, subir el trapecio o tirar la cabeza adelante." },
  bajada: { name: "Bajada", look: "Bajá en 2–3 s por el mismo camino y frená antes de tocar los muslos, sin soltar la tensión.", avoid: "Dejar caer las mancuernas o rebotar abajo para la próxima." },
};
const ACT = {
  abajo: { deltM: 0.15, deltA: 0.08, deltP: 0.05, trapU: 0.1 },
  subida: { deltM: 0.9, deltA: 0.5, deltP: 0.3, trapU: 0.4 },
  arriba: { deltM: 1, deltA: 0.55, deltP: 0.35, trapU: 0.55 },
  bajada: { deltM: 0.65, deltA: 0.35, deltP: 0.2, trapU: 0.3 },
};

return { W, H, poseAt, projection, back, MUSCLES, BARS, joints, frame, metric, FIG, TITLE, LABEL, KEYS, CAPTION, TIMING, PHASES, ACT };
