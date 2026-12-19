// Press militar con mancuernas, sentado en banco con respaldo a ~80°.
// Unidades cm. x = hacia donde mira el atleta, z = arriba; su derecha queda en -y. Vista de frente y a la derecha.
// Técnica: espalda y cabeza apoyadas, lumbar contra el respaldo (sin arco), pies firmes. Abajo: mancuernas a la
// altura de las orejas, codos un poco adelante del costado (plano escapular) y antebrazos verticales. Empuje
// hacia arriba y apenas hacia adentro hasta casi extender, sin chocar las mancuernas ni trabar los codos.
// Músculos (cualitativo): deltoides anterior el más activo, deltoides medio y tríceps altos (el tríceps sube al
// final), pectoral superior y trapecio superior moderados (Saeterbakken 2013, Kohler 2010). Concéntrica > excéntrica.

const { add, sub, mul, unit, rad, deg, lerp, lerp3 } = B;
const SEG = B.segments();
const W = 640;
const H = 460;
const AZ = -38;
const EL = 16;

const MAT = { x: -52, y: -50, w: 108, d: 100, r: 3 };
const SEAT = { x: -24, y: -16, w: 40, d: 32, r: 4, z: 44, h: 7 };
const BACK_TILT = rad(10); // respaldo a 80° del piso
const U = [-Math.sin(BACK_TILT), 0, Math.cos(BACK_TILT)]; // hacia arriba del respaldo
const N = [Math.cos(BACK_TILT), 0, Math.sin(BACK_TILT)]; // frente del respaldo
const BACK0 = [-24, 0, SEAT.z + SEAT.h - 1]; // borde bajo del respaldo (cara de adelante)

const A = U;
const F = N;
const R = B.cross(F, A); // [0,-1,0]: la derecha
const T = SEG.trunk;
const HIP_C = add(add(BACK0, mul(N, 12.5)), mul(U, 2.5));
const HIP = { R: add(HIP_C, mul(R, SEG.hipHalf)), L: add(HIP_C, mul(R, -SEG.hipHalf)) };
const ANKLE = { R: [HIP_C[0] + 46, -(SEG.hipHalf + 9), SEG.ankleH], L: [HIP_C[0] + 46, SEG.hipHalf + 9, SEG.ankleH] };
const KNEE = { R: B.joint2(HIP.R, ANKLE.R, SEG.thigh, SEG.shank, [1, 0, 1]), L: B.joint2(HIP.L, ANKLE.L, SEG.thigh, SEG.shank, [1, 0, 1]) };
const SH_C = add(HIP_C, mul(A, T));
const NECK = add(SH_C, mul(A, 6));
const HEAD = add(NECK, mul(unit(add(A, mul(F, 0.06))), 15));
const sides = { R: 1, L: -1 };

const PLANE = rad(30); // codos un poco adelante del costado

function armAt(side, u) {
  const sg = sides[side];
  const sh = add(add(SH_C, mul(R, sg * SEG.shoulderHalf)), mul(F, 1.5));
  const lat = add(mul(R, sg * Math.cos(PLANE)), mul(F, Math.sin(PLANE)));
  // abajo: codo apenas debajo del hombro y antebrazo vertical
  const elbow0 = add(sh, mul(unit(add(mul(lat, Math.cos(rad(14))), [0, 0, -Math.sin(rad(14))])), SEG.upperArm));
  const wrist0 = add(elbow0, [0, 0, SEG.forearm]);
  // arriba: brazo casi extendido, mancuernas sobre los hombros y apenas hacia adentro
  const wrist1 = add(sh, mul(unit(add(add([0, 0, 1], mul(F, 0.1)), mul(R, sg * 0.12))), SEG.upperArm + SEG.forearm - 1.2));
  const wrist = lerp3(wrist0, wrist1, u);
  const elbow = B.joint2(sh, wrist, SEG.upperArm, SEG.forearm, add(mul(lat, 1), [0, 0, -0.3]));
  const fd = unit(sub(wrist, elbow));
  const grip = add(wrist, mul(fd, 5.2));
  const ang = deg(Math.acos(Math.max(-1, Math.min(1, B.dot(unit(sub(sh, elbow)), unit(sub(wrist, elbow)))))));
  return { sh, elbow, wrist, grip, ang };
}
const poseAt = (u) => ({ R: armAt("R", u), L: armAt("L", u) });

function projection() {
  const top = poseAt(1), bot = poseAt(0);
  const pts = [...k.boxCorners(MAT, -2.5, 0), add(top.R.grip, [0, -8, 12]), add(top.L.grip, [0, 8, 12]), add(bot.R.grip, [0, -12, 0]), add(bot.L.grip, [0, 12, 0]), add(BACK0, mul(U, 70))];
  return k.fitProjection(pts, W, H, { pad: 16, azimuth: AZ, elevation: EL });
}

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);

function back(P) {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: -34, y: -24, w: 70, d: 48, r: 10 }, 0, 0.1, P)}"/>`);
  out.push(S(k.slabOf(MAT, -2.5, 2.5, P, 3, 0.6), { tone: "lo" }));
  for (const x of [MAT.x + 36, MAT.x + 72]) out.push(L(k.lineOnTop([x, MAT.y], [x, MAT.y + MAT.d], 0, P), { tone: "faint" }));
  out.push(L(k.lineOnTop([MAT.x, MAT.y + 50], [MAT.x + MAT.w, MAT.y + 50], 0, P), { tone: "faint" }));
  // base en T y columna
  out.push(S(k.slabOf({ x: -36, y: -22, w: 8, d: 44, r: 1.4 }, 0, 5, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf({ x: 8, y: -20, w: 8, d: 40, r: 1.4 }, 0, 5, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf({ x: -32, y: -3, w: 44, d: 6, r: 0.8 }, 5, 4, P, 3, 0.3), { tone: "mid" }));
  out.push(S(k.slabOf({ x: -9, y: -3.5, w: 7, d: 7, r: 0.8 }, 9, SEAT.z - 11, P, 3, 0.3), { tone: "mid" }));
  // asiento
  out.push(S(k.slabOf(k.insetPlan(SEAT, 1), SEAT.z - 2, 2, P, 4), { tone: "lo" }));
  out.push(S(k.slabOf(SEAT, SEAT.z, SEAT.h, P, 8, 1.2), { tone: "mid", inner: L(k.sideSeam(SEAT, SEAT.z + SEAT.h - 1.8, P), { tone: "faint" }) }));
  // soporte y respaldo inclinado
  const rail = G.frameOf(add(BACK0, mul(N, -7.5)), mul(N, -1), U, [0, 1, 0]);
  out.push(S(G.prismOf(rail, [[-6, -3], [60, -3], [60, 3], [-6, 3]], 0, 3.2, P), { tone: "mid" }));
  out.push(S(k.slabOf({ x: -34, y: -3, w: 6, d: 6, r: 0.8 }, 9, SEAT.z - 2, P, 3, 0.3), { tone: "mid" }));
  const pad = G.frameOf(BACK0, mul(N, -1), U, [0, 1, 0]);
  out.push(S(G.prismOf(pad, [[0, -14], [64, -14], [66, -12], [66, 12], [64, 14], [0, 14]], 0, 5.5, P), { tone: "mid" }));
  return out.join("");
}

// Mancuerna con el mango a lo largo de y (agarre prono).
function dumbbell(c, P) {
  const Fd = G.frameOf(c, [0, 1, 0], [0, 0, 1], [1, 0, 0]);
  const h = 6.4;
  const items = [];
  const d0 = k.depthOf(c, P);
  for (const sign of [-1, 1]) {
    const near = k.depthOf(add(c, [0, sign, 0]), P) > d0;
    const bias = near ? 40 : -40;
    const s0 = sign * h, sC = s0 + sign * 1.4, sP1 = sC + sign * 2.4, sP2 = sP1 + sign * 2.1, sN = sP2 + sign * 1.5;
    const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const parts = [
      [lo(s0, sC), 2.6, "mid"],
      [lo(sC, sP1), 8.6, "mid", true],
      [lo(sP1, sP2), 7.4, "mid"],
      [lo(sP2, sN), 2.8, "lo"],
    ];
    parts.forEach(([[a, b], r, tone, face], i) => {
      const inner = face ? L(G.circleOf(Fd, sign > 0 ? b : a, r - 2.1, P), { tone: "faint" }) : undefined;
      items.push({ d: d0 + bias + (near ? i : -i) * 0.1, svg: S(G.disc(a, b, r, Fd, P, { bevel: 0.5 }), { tone, inner }) });
    });
  }
  items.push({ d: d0 - 0.5, svg: S(G.disc(-h, h, 1.6, Fd, P), { tone: "mid", inner: L(G.ribsOf(Fd, -h + 1, h - 1, 1.6, 18, P, { least: 0.25 }), { tone: "lo" }) }) });
  return items;
}

const MUSCLES = ["deltA", "deltM", "triceps", "pec", "trapU"];
const BARS = { deltA: "Deltoides anterior", deltM: "Deltoides lateral", triceps: "Tríceps", pec: "Pectoral superior", trapU: "Trapecio superior" };

function joints(u) {
  const p = poseAt(u);
  const foot = (an) => ({ heel: add(an, [-4, 0, -4.4]), toe: add(an, [SEG.footLen - 6, an[1] > 0 ? 3 : -3, -4.4]) });
  const fR = foot(ANKLE.R), fL = foot(ANKLE.L);
  return {
    hipC: HIP_C, a: A, f: F, T,
    sh: { R: p.R.sh, L: p.L.sh },
    el: { R: p.R.elbow, L: p.L.elbow },
    wr: { R: p.R.wrist, L: p.L.wrist },
    hand: { R: { c: p.R.grip, dir: [0, 1, 0] }, L: { c: p.L.grip, dir: [0, 1, 0] } },
    armFront: { R: F, L: F },
    hip: HIP, kn: KNEE, an: ANKLE,
    heel: { R: fR.heel, L: fL.heel },
    toe: { R: fR.toe, L: fL.toe },
    neck: NECK, head: HEAD,
    muscles: { deltA: ["R", "L"], deltM: ["R", "L"], triceps: ["R", "L"], pec: ["R", "L"], trapU: ["R", "L"] },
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

const metric = (u) => `codo ${Math.round(poseAt(u).R.ang)}°`;

const FIG = "Press";
const TITLE = "Militar con mancuernas";
const LABEL = "Maniquí sentado en un banco con respaldo casi vertical, visto de frente y un poco de costado, empujando dos mancuernas desde la altura de las orejas hasta arriba de la cabeza, con los codos un poco adelante del cuerpo. Las zonas rojas muestran los músculos que trabajan en cada fase.";
const KEYS = [{ mark: "dotted", label: "Camino de la mancuerna" }];
const CAPTION = "Sentado con el respaldo casi vertical: espalda, cabeza y lumbar apoyadas, pies firmes. Abajo las mancuernas a la altura de las orejas, codos un poco adelante y antebrazos verticales. Empujá hasta casi extender. Subida en 1 s, bajada en 2–3 s.";

const TIMING = [
  { key: "abajo", hold: true, u: 0, dur: 0.8 },
  { key: "empuje", from: 0, to: 1, dur: 1.2 },
  { key: "arriba", hold: true, u: 1, dur: 0.6 },
  { key: "bajada", from: 1, to: 0, dur: 2.4 },
];
const PHASES = {
  abajo: { name: "Abajo", look: "Mancuernas a la altura de las orejas, codos un poco adelante del costado y antebrazos verticales. Glúteos y abdomen firmes, lumbar contra el respaldo.", avoid: "Codos totalmente abiertos en cruz (aprieta el hombro) o bajar más allá de donde no duela." },
  empuje: { name: "Empuje", look: "Empujá hacia arriba y apenas hacia adentro. Costillas abajo: la espalda no se despega del respaldo.", avoid: "Arquear la lumbar para subir más peso. Si pasa, bajá el peso." },
  arriba: { name: "Arriba", look: "Brazos casi extendidos, mancuernas sobre los hombros, cerca pero sin chocarlas. Hombros lejos de las orejas.", avoid: "Trabar los codos o tirar la cabeza adelante." },
  bajada: { name: "Bajada", look: "Bajá en 2–3 s por el mismo camino, hasta las orejas.", avoid: "Dejar caer las mancuernas o rebotar abajo." },
};
const ACT = {
  abajo: { deltA: 0.25, deltM: 0.15, triceps: 0.1, pec: 0.1, trapU: 0.1 },
  empuje: { deltA: 0.95, deltM: 0.65, triceps: 0.6, pec: 0.35, trapU: 0.45 },
  arriba: { deltA: 0.7, deltM: 0.55, triceps: 0.85, pec: 0.2, trapU: 0.55 },
  bajada: { deltA: 0.65, deltM: 0.45, triceps: 0.45, pec: 0.25, trapU: 0.3 },
};

return { W, H, poseAt, projection, back, MUSCLES, BARS, joints, frame, metric, FIG, TITLE, LABEL, KEYS, CAPTION, TIMING, PHASES, ACT };
