// Face pulls (id 1g0h73r6wn5x): polea a la altura de la cara con soga, de pie.
// Unidades cm. x = hacia la máquina (donde mira el atleta), z = arriba; su derecha queda en -y.
// Técnica: de pie, rodillas sueltas, tronco quieto. Adelante brazos largos con las escápulas adelantadas; primero
// se retraen las escápulas y después se tira hacia la frente separando las manos, con los codos altos (a la altura
// de los hombros) y rotando los hombros hacia afuera: al final las manos quedan a los costados de la cabeza (codo ~70°).
// Músculos (cualitativo): deltoides posterior, trapecio medio/romboides e infraespinoso (rotadores externos) son los
// protagonistas; deltoides medio acompaña; el trapecio superior no debería dominar (si sube, el peso es mucho).

const { add, sub, mul, unit, rad, deg, lerp, lerp3, smooth } = B;
const SEG = B.segments();
const W = 640;
const H = 470;
const AZ = 236;
const EL = 20;

const LEAN = rad(4); // apenas hacia atrás
const A = [-Math.sin(LEAN), 0, Math.cos(LEAN)];
const F = [Math.cos(LEAN), 0, Math.sin(LEAN)];
const R = B.cross(F, A); // [0,-1,0]
const T = SEG.trunk;

const ANKLE = { R: [-2, -(SEG.hipHalf + 4), SEG.ankleH], L: [-2, SEG.hipHalf + 4, SEG.ankleH] };
const HIP_C = [-1, 0, SEG.ankleH + SEG.shank + SEG.thigh - 2.4];
const HIP = { R: add(HIP_C, mul(R, SEG.hipHalf)), L: add(HIP_C, mul(R, -SEG.hipHalf)) };
const KNEE = { R: B.joint2(HIP.R, ANKLE.R, SEG.thigh, SEG.shank, [1, 0, 0]), L: B.joint2(HIP.L, ANKLE.L, SEG.thigh, SEG.shank, [1, 0, 0]) };
const SH_C = add(HIP_C, mul(A, T));
const NECK = add(SH_C, mul(A, 6));
const HEAD = add(NECK, mul(unit(add(A, mul(F, 0.08))), 15));
const sides = { R: 1, L: -1 };

const TOWER_X = 112;
const PULLEY = [TOWER_X - 9, 0, HEAD[2] - 4];
const PROT = [4.2, 0, 0];
const RET = [-2.4, 0, -0.4];
const U_SCAP = 0.2;
const shAt = (sg, s) => add(add(SH_C, add(mul(R, sg * SEG.shoulderHalf), mul(F, 1))), lerp3(PROT, RET, s));

const reach = SEG.upperArm + SEG.forearm - 2;
// manos (centro del puño) adelante, atrás y al final de la fase de escápulas
const HAND0 = (sg) => {
  const sh = shAt(sg, 0);
  const tgt = [sh[0] + 60, sg * -5 + 0, PULLEY[2] - 2];
  const d = unit(sub(tgt, sh));
  return add(sh, mul(d, reach));
};
const HAND1 = (sg) => add(shAt(sg, 1), add(mul(R, sg * 24), [6, 0, 24]));

function poseAt(u) {
  const s = smooth(Math.min(1, u / U_SCAP));
  const v = smooth(Math.max(0, (u - U_SCAP) / (1 - U_SCAP)));
  const out = { s, v };
  for (const side of ["R", "L"]) {
    const sg = sides[side];
    const sh = shAt(sg, s);
    const h0 = add(HAND0(sg), lerp3([0, 0, 0], sub(RET, PROT), s));
    const hand = lerp3(h0, HAND1(sg), v);
    const wrist = add(hand, [0, 0, -3.5]);
    // codos altos y abiertos: el pliegue va hacia el costado
    const bend = add(mul(R, sg), [-0.25, 0, -0.15]);
    const elbow = B.joint2(sh, wrist, SEG.upperArm, SEG.forearm, bend);
    out[side] = { sh, hand, wrist, elbow };
  }
  const r = out.R;
  out.elbowAngle = deg(Math.acos(B.dot(unit(sub(r.sh, r.elbow)), unit(sub(r.wrist, r.elbow)))));
  return out;
}

function projection() {
  const pts = [[-46, -50, 0], [TOWER_X + 22, -50, 0], [-46, 50, 0], [TOWER_X + 22, 50, 0], [TOWER_X, 0, 212], add(HEAD, [0, 0, 12])];
  return k.fitProjection(pts, W, H, { pad: 14, azimuth: AZ, elevation: EL });
}

function back(P) {
  const out = [];
  out.push(Y.mat(P, { x: -46, y: -50, w: TOWER_X + 68, d: 100, r: 3 }, { x: -22, y: -24, w: 40, d: 48, r: 10 }));
  // torre: base, dos columnas, viga arriba, guías, pila y la columna con el carro de la polea
  out.push(Y.beamY(P, TOWER_X, -26, 26, 3, 6));
  out.push(Y.beamX(P, TOWER_X - 14, TOWER_X + 16, 0, 3, 6));
  out.push(Y.post(P, TOWER_X + 8, -11, 6, 6, 6, 200));
  out.push(Y.post(P, TOWER_X + 8, 11, 6, 6, 6, 200));
  out.push(Y.beamY(P, TOWER_X + 8, -14, 14, 206, 6));
  for (const y of [-4.4, 4.4]) out.push(Y.rod(P, [TOWER_X + 8, y, 6], [TOWER_X + 8, y, 184], 0.8, "lo"));
  out.push(Y.post(P, TOWER_X - 2, 0, 5, 5, 6, 196));
  out.push(Y.pulley(P, [TOWER_X + 3, 0, 196], [0, 1, 0]));
  // carro a la altura de la cara
  out.push(Y.post(P, TOWER_X - 4.5, 0, 6, 9, PULLEY[2] - 6, 12, "lo"));
  out.push(Y.pulley(P, PULLEY, [0, 1, 0], 4.8));
  out.push(Y.cable(P, [add(PULLEY, [2, 0, 4.8]), [TOWER_X - 2, 0, 196 - 5.5], [TOWER_X + 8.5, 0, 196 + 0.5], [TOWER_X + 8.5, 0, 150]]));
  return out.join("");
}

// Soga: dos ramas desde el mosquetón hasta los puños, con tope en cada punta.
function rope(P, p) {
  const mid = lerp3(p.R.hand, p.L.hand, 0.5);
  const toward = unit(sub(PULLEY, mid));
  const clip = add(mid, mul(toward, lerp(18, 26, p.v)));
  const items = [];
  for (const side of ["R", "L"]) {
    const h = p[side].hand;
    const end = add(h, [0, 0, -4.2]);
    const top = add(h, [0, 0, 4]);
    const svg = Y.rod(P, clip, top, 1.1, "lo") + Y.rod(P, top, end, 1.1, "lo") + k.solidSvg(G.sphereOf(end, 1.9, P, { steps: 16 }), { tone: "lo" });
    items.push({ d: k.depthOf(h, P) - 2, lay: side === "R" ? 1 : -1, svg });
  }
  items.push({ d: k.depthOf(clip, P), lay: 0, svg: k.solidSvg(G.disc(-0.6, 0.6, 2.1, G.frameAlong(clip, [0, 1, 0]), P), { tone: "mid" }) });
  items.push({ d: k.depthOf(clip, P) - 30, lay: 0, svg: Y.cable(P, [clip, add(PULLEY, [-1.5, 0, 0])]) });
  return { items, clip };
}

let BODY = null;
let TRACK = null;
const MUSCLES = ["deltP", "trap", "infra", "deltM", "trapU"];
const BARS = { deltP: "Deltoides posterior", trap: "Trapecio medio / romboides", infra: "Infraespinoso (rota afuera)", deltM: "Deltoides lateral", trapU: "Trapecio superior (que no mande)" };

function joints(u) {
  const p = poseAt(u);
  const foot = (an) => ({ heel: add(an, [-4, 0, -4.4]), toe: add(an, [SEG.footLen - 6, an[1] > 0 ? 3 : -3, -4.4]) });
  const fR = foot(ANKLE.R), fL = foot(ANKLE.L);
  return {
    hipC: HIP_C, a: A, f: F, T,
    sh: { R: p.R.sh, L: p.L.sh }, el: { R: p.R.elbow, L: p.L.elbow }, wr: { R: p.R.wrist, L: p.L.wrist },
    hand: { R: { c: p.R.hand, dir: [0, 0, 1] }, L: { c: p.L.hand, dir: [0, 0, 1] } },
    armFront: { R: [0, 0, 1], L: [0, 0, 1] },
    hip: HIP, kn: KNEE, an: ANKLE,
    heel: { R: fR.heel, L: fL.heel }, toe: { R: fR.toe, L: fL.toe },
    neck: NECK, head: HEAD,
    scap: { R: p.s, L: p.s },
    lit: ["scapR", "scapL"],
    muscles: { deltP: ["R", "L"], trap: ["R", "L"], infra: ["R", "L"], deltM: ["R", "L"], trapU: ["R", "L"] },
  };
}

function frame(u, P) {
  BODY ??= B.makeBody(P);
  const p = poseAt(u);
  const items = BODY.draw(joints(u));
  for (const it of rope(P, p).items) items.push(it);
  const travel = B.len(sub(HAND0(1), p.R.hand));
  items.push({ d: -1e5, lay: -2, svg: Y.stack(P, { x: TOWER_X + 8, y: 0, w: 14, d: 10, z0: 8, plates: 12, lift: travel * 0.45, pin: 5, along: "y" }) });
  if (!TRACK) {
    const pts = Array.from({ length: 13 }, (_, i) => poseAt(i / 12).R.elbow).map((q) => k.iso(q, P));
    TRACK = `<g class="tx-track">${k.wireSvg(pts[0], pts[pts.length - 1], { via: pts.slice(1, -1), tone: "mid", dotted: true, size: 1.1 })}</g>`;
  }
  items.push({ d: 0, lay: 1.5, svg: TRACK });
  return B.sortJoin(items);
}

const metric = (u) => `codo ${Math.round(poseAt(u).elbowAngle)}°`;
const FIG = "Face pulls";
const TITLE = "Polea alta con soga";
const LABEL = "Maniquí de pie frente a una polea a la altura de la cara, visto desde atrás y de costado. Primero junta las escápulas, resaltadas, y después tira de la soga hacia la frente separando las manos, con los codos altos, hasta dejar las manos a los costados de la cabeza. Las zonas rojas muestran los músculos que trabajan.";
const KEYS = [
  { mark: "lit", label: "Escápulas" },
  { mark: "dotted", label: "Camino del codo" },
];
const CAPTION = "Polea a la altura de la cara, liviano: 3 × 15 controlado. Primero las escápulas atrás, después la soga hacia la frente separando las manos, codos a la altura de los hombros. Al final, manos a los costados de la cabeza, a la altura de la frente. Bajada lenta. Es el ejercicio para los hombros caídos en la bici.";
const TIMING = [
  { key: "adelante", hold: true, u: 0, dur: 0.8 },
  { key: "escapula", from: 0, to: U_SCAP, dur: 0.45 },
  { key: "tiron", from: U_SCAP, to: 1, dur: 1.0 },
  { key: "atras", hold: true, u: 1, dur: 1.0 },
  { key: "vuelta", from: 1, to: 0, dur: 2.3 },
];
const PHASES = {
  adelante: { name: "Adelante", look: "Brazos largos hacia la polea, escápulas adelantadas. Tronco quieto, rodillas sueltas.", avoid: "Pararte tan cerca que la pila nunca baje, o colgarte del cable." },
  escapula: { name: "Escápulas", look: "Antes de doblar los codos, llevá las escápulas atrás y abajo.", avoid: "Encoger los hombros hacia las orejas." },
  tiron: { name: "Tirón", look: "Tirá hacia la frente separando las manos. Los codos van altos y abiertos, a la altura de los hombros.", avoid: "Bajar los codos y convertirlo en un remo, o tirar el tronco atrás." },
  atras: { name: "Atrás", look: "Manos a los costados de la cabeza, a la altura de la frente; codos altos y abiertos, pecho abierto. Aguantá 1 s.", avoid: "Arquear la lumbar o adelantar la cabeza." },
  vuelta: { name: "Vuelta", look: "Volvé en 2–3 s estirando los brazos y dejá que las escápulas se adelanten al final.", avoid: "Que la pila te tire los brazos de golpe." },
};
const ACT = {
  adelante: { deltP: 0.12, trap: 0.15, infra: 0.08, deltM: 0.08, trapU: 0.1 },
  escapula: { deltP: 0.3, trap: 0.75, infra: 0.2, deltM: 0.15, trapU: 0.2 },
  tiron: { deltP: 0.85, trap: 0.8, infra: 0.6, deltM: 0.5, trapU: 0.35 },
  atras: { deltP: 0.95, trap: 0.9, infra: 0.85, deltM: 0.55, trapU: 0.4 },
  vuelta: { deltP: 0.55, trap: 0.5, infra: 0.45, deltM: 0.3, trapU: 0.25 },
};

return { W, H, U_SCAP, poseAt, projection, back, MUSCLES, BARS, joints, frame, metric, FIG, TITLE, LABEL, KEYS, CAPTION, TIMING, PHASES, ACT };
