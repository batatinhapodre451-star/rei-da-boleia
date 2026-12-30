// Caminhões: cada marca tem perfil, grade e faróis próprios. Frente em +X, origem no eixo traseiro.
import * as THREE from 'three';
import { BRANDS } from './data.js';
import { V, Bag, MAT, SEG, paintMat, lamp, loft, rims, frontX, patch, canvasTex, fit, quads, plate, mkWheel } from './models-kit.js';
const BK = 0x121416, GR = 0x2b2f33, CH = 0xe6eaee, WH = 0xffffff;
// rake: recuo do topo do vidro; r: raio da quina; lean: recuo entre base e vidro; bump: cor do para-choque
const LOOK = {
  mb1113: {}, 
  cargo1722: { rake: .2, r: .16, bow: .03, lean: .04, bump: 'grey', roof: .1, visor: 0 },
  scania113: { rake: .13, r: .1, bow: .015, lean: .02, bump: 'paint', roof: .07, visor: 1, stack: 1 },
  constellation: { rake: .22, r: .27, bow: .06, lean: .05, bump: 'paint', roof: .14, visor: 1 },
  stralis: { rake: .24, r: .24, bow: .05, lean: .07, bump: 'paint', roof: .26, visor: 1 },
  axor2544: { rake: .2, r: .2, bow: .04, lean: .05, bump: 'paint', roof: .14, visor: 1 },
  meteor: { rake: .25, r: .26, bow: .06, lean: .06, bump: 'paint', roof: .3, visor: 1 },
  xf530: { rake: .17, r: .2, bow: .05, lean: .03, bump: 'paint', roof: .22, visor: 1 },
  tgx: { rake: .22, r: .22, bow: .05, lean: .06, bump: 'grey', roof: .25, visor: 1 },
  actros: { rake: .23, r: .25, bow: .06, lean: .08, bump: 'paint', roof: .3, visor: 1 },
  fh540: { rake: .32, r: .28, bow: .07, lean: .05, bump: 'paint', roof: .3, visor: 1 },
  s770: { rake: .15, r: .17, bow: .035, lean: .03, bump: 'paint', roof: .16, visor: 1 },
};
function face(id, P, wb) { // P(mat,cor,y0,y1,z0,z1,d)
  const bars = (y0, y1, w0, w1, n, mat, col, h = .035, d = .05) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t; P(mat, col, y - h / 2, y + h / 2, [-w, w], [-w, w], d); } };
  const grid = (y0, y1, w0, w1) => P('plastic', BK, y0, y1, [-w0, w0], [-w1, w1], .012);
  const bulbs = (y, zs, h = .1, w = .13, d = .055) => zs.forEach(z => { P('chrome', CH, y - h / 2 - .012, y + h / 2 + .012, [z - w / 2 - .012, z + w / 2 + .012], [z - w / 2 - .012, z + w / 2 + .012], d - .008); P('head', WH, y - h / 2, y + h / 2, [z - w / 2, z + w / 2], [z - w / 2, z + w / 2], d); });
  const lens = (y0, y1, a, b, c, e) => { P('gloss', BK, y0 - .02, y1 + .02, [a - .02, b + .02], [c - .02, e + .02], .025); };
  const G = {
    cargo1722() { grid(1.12, 1.62, .78, .86); bars(1.14, 1.6, .76, .84, 4, 'plastic', 0x3a3f44, .05, .035); P('plastic', GR, 1.7, wb - .03, [-1, 1], [-1, 1], .01); lens(.7, .92, .66, 1.12, .66, 1.12); bulbs(.81, [.78, .93]); P('ind', WH, .73, .89, [1.02, 1.12], [1.02, 1.12], .05); P('plastic', BK, .42, .56, [-.55, .55], [-.55, .55], .015); return { name: [1.775, .085], model: 1.2 }; },
    scania113() { grid(1.02, 1.78, 1.02, 1.02); bars(1.04, 1.76, 1.02, 1.02, 9, 'plastic', 0x34383c, .05, .04); P('chrome', CH, 1.0, 1.025, [-1.03, 1.03], [-1.03, 1.03], .045); P('chrome', CH, 1.78, 1.81, [-1.03, 1.03], [-1.03, 1.03], .045); lens(.66, .88, .62, 1.14, .62, 1.14); bulbs(.77, [.74, .92], .14, .15); P('ind', WH, .69, .85, [1.03, 1.13], [1.03, 1.13], .05); P('plastic', BK, .4, .54, [-.6, .6], [-.6, .6], .015); P('head', 0xffe28a, .43, .52, [.68, .86], [.68, .86], .04); return { name: [1.88, .14], model: 1.1, dark: 1 }; },
    constellation() { P('gloss', BK, 1.5, wb - .05, [-1.12, 1.12], [-1.12, 1.12], .012); grid(1.1, 1.46, .7, .8); bars(1.12, 1.44, .68, .78, 3, 'plastic', 0x4a5056, .05, .045); lens(.72, 1.02, .68, 1.13, .76, 1.2); bulbs(.84, [.8, .96], .14, .14); P('ind', WH, .78, 1.0, [1.07, 1.13], [1.1, 1.19], .045); grid(.44, .66, .62, .66); bars(.45, .65, .6, .64, 2, 'plastic', 0x4a5056, .03, .03); P('head', 0xfff0c0, .46, .56, [.78, .95], [.78, .95], .035); return { name: [1.66, .15], model: 1.28 }; },
    stralis() { grid(1.02, 1.7, .62, .86); bars(1.05, 1.68, .62, .84, 6, 'plastic', 0x3d4349, .04, .04); P('chrome', CH, 1.7, 1.735, [-.9, .9], [-.92, .92], .055); P('chrome', CH, .99, 1.02, [-.62, .62], [-.62, .62], .045); lens(.72, 1.1, .7, 1.1, .8, 1.22); bulbs(.84, [.82, .98], .12, .13); P('head', 0xe8f4ff, .97, 1.0, [.8, 1.12], [.82, 1.16], .055); P('ind', WH, 1.03, 1.08, [.86, 1.16], [.86, 1.18], .05); grid(.42, .88, .56, .6); bars(.45, .86, .54, .58, 4, 'plastic', 0x3d4349, .035, .035); return { name: [1.84, .15], model: 1.38, dark: 1 }; },
    axor2544() { grid(1.08, 1.74, .74, .88); bars(1.1, 1.72, .73, .86, 4, 'paint', WH, .085, .05); P('chrome', CH, 1.73, 1.75, [-.89, .89], [-.89, .89], .06); lens(.66, .98, .66, 1.12, .74, 1.21); bulbs(.8, [.78, .94], .15, .13); P('ind', WH, .72, .95, [1.05, 1.12], [1.09, 1.2], .045); grid(.42, .62, .5, .54); P('head', 0xfff0c0, .45, .55, [.68, .86], [.68, .86], .035); return { name: [1.85, .12], model: 1.0, dark: 1 }; },
    meteor() { P('gloss', BK, 1.62, wb - .05, [-1.06, 1.06], [-1.14, 1.14], .014); grid(1.0, 1.58, .66, .84); bars(1.02, 1.56, .66, .82, 5, 'gloss', 0x5a626a, .035, .05); P('chrome', CH, 1.585, 1.61, [-.86, .86], [-.88, .88], .05); lens(.74, 1.08, .7, 1.16, .84, 1.22); bulbs(.86, [.82, .97], .11, .12); P('head', 0xe8f4ff, 1.02, 1.05, [.86, 1.18], [.87, 1.2], .055); P('head', 0xe8f4ff, .8, 1.03, [1.08, 1.105], [1.14, 1.165], .05); P('ind', WH, .78, .82, [.74, 1.08], [.76, 1.1], .05); grid(.42, .84, .56, .64); bars(.44, .82, .55, .62, 3, 'gloss', 0x5a626a, .03, .04); return { name: [1.77, .17], model: 1.3 }; },
    xf530() { grid(.92, 1.68, .72, .92); bars(.95, 1.62, .72, .9, 7, 'plastic', 0x2f3439, .05, .035); P('chrome', CH, 1.66, 1.71, [-.94, .94], [-.94, .94], .06); P('chrome', CH, .92, 1.7, [.7, .735], [.905, .94], .055); P('chrome', CH, .89, .925, [-.735, .735], [-.735, .735], .055); lens(.64, .9, .78, 1.14, .82, 1.22); bulbs(.8, [.88, 1.02], .1, .11); P('head', 0xe8f4ff, .67, .7, [.82, 1.12], [.82, 1.12], .055); P('head', 0xe8f4ff, .7, .88, [.8, .83], [.83, .86], .055); P('ind', WH, .74, .88, [1.1, 1.15], [1.12, 1.2], .045); grid(.4, .84, .62, .66); bars(.43, .82, .6, .64, 4, 'plastic', 0x2f3439, .04, .035); return { name: [1.8, .18], model: 1.42, dark: 1 }; },
    tgx() { P('gloss', BK, 1.42, 1.78, [-.96, .96], [-1.02, 1.02], .014); P('chrome', CH, 1.4, 1.425, [-.94, .94], [-.94, .94], .05); grid(.86, 1.39, .5, .86); bars(.9, 1.37, .52, .84, 5, 'plastic', 0x474d53, .04, .045); lens(.72, 1.06, .62, 1.12, .86, 1.22); bulbs(.86, [.82, .97], .11, .12); P('head', 0xe8f4ff, .75, .775, [.68, 1.1], [.68, 1.1], .055); P('head', 0xe8f4ff, .78, 1.02, [1.08, 1.105], [1.15, 1.175], .05); P('ind', WH, 1.0, 1.04, [.86, 1.12], [.88, 1.13], .05); grid(.42, .72, .7, .56); bars(.44, .7, .66, .56, 3, 'plastic', 0x474d53, .035, .035); return { name: [1.6, .2], model: 1.18 }; },
    actros() { grid(.96, 1.72, .92, .7); bars(.99, 1.7, .9, .7, 5, 'chrome', 0xaab2b9, .05, .055); P('chrome', CH, .94, .965, [-.93, .93], [-.93, .93], .05); lens(.68, .92, .66, 1.14, .74, 1.23); bulbs(.79, [.86, 1.0], .1, .11); P('head', 0xe8f4ff, .86, .89, [.74, 1.16], [.76, 1.18], .055); P('head', 0xe8f4ff, .7, .86, [.7, .725], [.74, .765], .055); P('ind', WH, .71, .745, [.8, 1.12], [.8, 1.12], .05); grid(.4, .66, .84, .58); bars(.42, .64, .8, .58, 2, 'plastic', 0x565d64, .03, .035); return { name: [1.83, .13], model: 1.2, dark: 1 }; },
    fh540() { grid(1.0, 1.66, .72, .84); bars(1.02, 1.64, .71, .82, 8, 'gloss', 0x4c545c, .03, .045); P('chrome', CH, 1.655, 1.685, [-.85, .85], [-.86, .86], .05); lens(.72, 1.34, .74, 1.12, .94, 1.225); bulbs(.86, [.86, 1.0], .13, .12); P('head', 0xe8f4ff, .76, 1.3, [1.07, 1.1], [1.17, 1.205], .055); P('head', 0xe8f4ff, 1.0, 1.29, [.86, .885], [1.11, 1.135], .055); P('ind', WH, .74, .77, [.78, 1.06], [.78, 1.06], .05); grid(.42, .9, .6, .66); bars(.45, .88, .58, .64, 5, 'gloss', 0x4c545c, .03, .035); return { name: [1.81, .17], model: 1.32, dark: 1 }; },
    s770() { grid(1.36, 1.72, .98, .9); bars(1.38, 1.7, .97, .9, 3, 'gloss', 0x3a4046, .06, .05); P('chrome', CH, 1.72, 1.74, [-.91, .91], [-.9, .9], .05); grid(.98, 1.32, .84, .96); bars(1.0, 1.3, .84, .95, 3, 'gloss', 0x3a4046, .055, .05); P('chrome', CH, 1.325, 1.345, [-.98, .98], [-.98, .98], .055); lens(.72, 1.0, .74, 1.1, .92, 1.23); bulbs(.86, [.89, 1.02], .11, .11); P('head', 0xe8f4ff, .94, .98, [.93, 1.17], [.95, 1.2], .055); P('head', 0xe8f4ff, .75, .94, [1.1, 1.12], [1.16, 1.18], .05); P('ind', WH, .74, .77, [.8, 1.08], [.8, 1.08], .05); grid(.42, .92, .64, .76); bars(.45, .9, .62, .74, 4, 'gloss', 0x3a4046, .05, .04); P('head', 0xfff0c0, .46, .54, [.82, 1.0], [.82, 1.0], .035); return { name: [1.86, .19], model: 1.53, dark: 1, v8: 1 }; },
  };
  return G[id]();
}
const lum = h => { const c = new THREE.Color(h); return c.r * .3 + c.g * .6 + c.b * .1; };
export function buildTruck(spec, { color = spec.colors[0], plate: pl = 'BRA2E19', company = '', interior = true } = {}) {
  const S = LOOK[spec.id] ? LOOK[spec.id] : LOOK.axor2544, cls = spec.body === 'classic', ax3 = spec.axles > 2, group = new THREE.Group(), b = new Bag(), wheels = [];
  const E = { classic: 2.06, flat: 2.3, mid: 2.4, high: 2.5 }[spec.body], roof = { classic: 2.68, flat: 3.02, mid: 3.32, high: 3.82 }[spec.body];
  const WB = cls ? 3.9 : ax3 ? 3.9 : 3.7, r = cls ? .5 : .52, over = cls ? .95 : 1.42, F = WB + over, wb = E - (cls ? .36 : .42), wt = E + (cls ? .36 : .46);
  const Fw = cls ? 3.42 : F, back = Fw - (cls ? 1.52 : spec.body === 'flat' ? 2.15 : 2.3), ex = Fw - (cls ? .92 : 1.22), eye = V(ex, E, cls ? -.5 : -.62), hw = cls ? 1.02 : 1.24;
  const base = cls ? .95 : 1.1, L = [], q = S.r || .22, bow = S.bow ?? .08, lean = S.lean ?? .06, rake = S.rake ?? .2, rf = cls ? .22 : S.roof;
  const lev = (y, f, w, o = {}) => L.push({ y, f, b: back, w, r: q, bow, s: [f - (cls ? .22 : q + .06), back + (cls ? .34 : spec.body === 'flat' ? .62 : .95)], ...o });
  lev(base, Fw, hw); lev((base + wb) / 2, Fw - lean * .3, hw + .01); lev(wb, Fw - lean, hw);
  lev(E, Fw - lean - rake * .45, hw - .012); lev(wt, Fw - lean - rake, hw - .035);
  const top = roof - wt, fr = Fw - lean - rake;
  if (spec.body === 'high') { lev(wt + .1, fr - .03, hw - .04); lev(wt + top * .55, fr - .1, hw - .05); }
  for (const t of [.55, .8, .93, 1]) { const k = 1 - Math.sqrt(1 - t * t), h = Math.min(top, .3); lev(roof - h * (1 - t), fr - (spec.body === 'high' ? .1 : 0) - rf * k * 1.6 - .02, hw - .05 - .2 * k, { b: back + .12 * k }); }
  const n = L.length, isWin = i => i === 2 || i === 3, wsMax = SEG.arc - 2, sideSeg = SEG.side + 1;
  const open = (i, s) => isWin(i) && (s < wsMax || s === sideSeg);
  const two = spec.id === 'mb1113';
  const Ro = loft(L, (i, s) => open(i, s) ? ['glass', WH] : isWin(i) && s < SEG.side + 1 && !cls ? ['gloss', BK] : ['paint', two && i > 3 ? WH : WH], b);
  // para-choque e grade
  let info = { name: [1.4, .1], model: 1.2 };
  const Lb = cls ? null : [[.34, -.05], [.4, -.01], [.62, .02], [.92, .02], [1.1, 0]].map(([y, d]) => ({ y, f: F + d, b: F - .74, w: hw + .005, r: q, bow, s: [F - .3, F - .45] }));
  const all = cls ? L : [...Lb.slice(0, -1), ...L];
  if (!cls) {
    loft(Lb, (i, s) => s > SEG.side + 1 ? ['plastic', GR] : s === SEG.side + 1 || (i < 2 && S.bump === 'grey') ? ['plastic', GR] : ['paint', WH], b, { cap: false });
    info = face(spec.id, (m, c, y0, y1, z0, z1, d) => patch(b, all, m, c, y0, y1, z0, z1, d), wb);
    for (const s of [-1, 1]) { for (const y of [.44, .7, .94]) b.box('chrome', 0x9aa0a6, F - .53, y, s * (hw - .02), .4, .03, .12); // degraus
      b.box('plastic', BK, F - .53, .72, s * (hw - .04), .42, .72, .06);
      const a = new THREE.Shape(); a.absarc(WB, r, r + .15, -.1, Math.PI + .1, false); a.absarc(WB, r, r + .08, Math.PI + .1, -.1, true); b.extrude('plastic', GR, a, .4, s * (hw - .19), .012);
      b.box('plastic', GR, back + .1, .86, s * (hw - .1), .16, .5, .2);
      b.box('plastic', BK, WB - r - .17, .42, s * (hw - .2), .02, .5, .38, 0);
      // porta: fresta, maçaneta e friso
      const dx = Fw - q - .12 - lean, bx = L[2].s[1]; for (const x of [dx, bx - .02]) b.box('plastic', BK, x, (base + wb) / 2 + .02, s * (hw + .008), .012, wb - base, .012, 0);
      b.box('chrome', 0x8e959b, bx + .16, wb - .16, s * (hw + .025), .2, .04, .03);
      b.tube('chrome', CH, [[bx - .1, base + .1, s * (hw + .01)], [bx - .1, base + .16, s * (hw + .06)], [bx - .1, wb + .4, s * (hw + .06)], [bx - .1, wb + .46, s * (hw - .01)]], .014, 12);
      b.box('marker', WH, F - 1.0, base + .1, s * (hw + .015), .09, .04, .02, 0); }
    // limpadores
    for (const z of [-.62, .12, .72]) { const y = wb + .05; b.tube('plastic', BK, [[frontX(all, y - .06, z) + .02, y - .06, z], [frontX(all, y + .01, z + .22) + .03, y + .01, z + .22], [frontX(all, y + .03, z + .46) + .015, y + .03, Math.min(z + .46, 1)]], .009, 8); }
    if (S.visor) patch(b, L.map(l => ({ ...l, f: l.f + .13 })), 'plastic', 0x14181c, wt - .1, wt + .08, [-1.03, 1.03], [-1.05, 1.05], .012);
    const ly = spec.body === 'high' ? wt + top * .42 : roof - .12; for (const z of [-.9, -.3, .3, .9]) b.box('marker', WH, frontX(L, ly, z) + .015, ly, z, .03, .035, .12, 0);
    if (spec.body === 'mid') { const y0 = roof - .06, D = [[0, 0, 1.0], [.18, .14, 1.0], [.36, .42, .96], [.46, .72, .88], [.48, .95, .78]].map(([y, d, w]) => ({ y: y0 + y, f: fr - .42 - d, b: back + .1, w, r: .2, bow: .1, s: [back + .5, back + .3] })); loft(D, () => ['paint', WH], b); }
    if (spec.body === 'high' && spec.id === 's770') for (const z of [-.62, -.22, .22, .62]) { b.cyl('chrome', CH, fr - .28, roof + .1, z, .1, .1, 'x', 18, .11); b.cyl('head', WH, fr - .22, roof + .1, z, .09, .012, 'x', 18); }
    if (spec.id === 'scania113' || spec.id === 'fh540') for (const s of [-1, 1]) { b.cyl('chrome', CH, back + .7, roof + .07, s * .5, .035, .55, 'x', 12); b.cyl('chrome', CH, back + 1.02, roof + .07, s * .5, .035, .14, 'x', 14, .085); }
  } else {
    // bicudo: capô em seções ao longo de X
    const sec = [[3.34, .8, 1.7], [3.7, .78, 1.68], [4.2, .72, 1.63], [4.55, .67, 1.57], [4.72, .62, 1.49], [4.78, .55, 1.38]], pos = [], idx = [], K = 16;
    sec.forEach(([x, w, h]) => { for (let k = 0; k <= K; k++) { const a = k / K * Math.PI, c = Math.cos(a), s = Math.sin(a), e = .42; pos.push(x, .95 + (h - .95) * Math.pow(s, e), w * Math.sign(c) * Math.pow(Math.abs(c), e)); } });
    const W = K + 1; for (let i = 0; i < sec.length - 1; i++) for (let k = 0; k < K; k++) { const a = i * W + k, c = a + W; idx.push(a, a + 1, c + 1, a, c + 1, c); }
    const o = pos.length / 3; pos.push(4.785, 1.1, 0); for (let k = 0; k < K; k++) idx.push((sec.length - 1) * W + k, (sec.length - 1) * W + k + 1, o);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add('paint', g);
    b.tube('chrome', CH, sec.slice(0, 5).map(([x, , h]) => [x, h + .008, 0]), .014, 20); b.box('paint', WH, 4.72, .84, 0, .08, .3, 1.5, .03); for (const s of [-1, 1]) b.box('paint', WH, 4.73, 1.08, s * .62, .06, .5, .3, .025);
    b.box('plastic', BK, 4.77, 1.14, 0, .06, .44, .92, .02); for (let i = 0; i < 6; i++) b.box('chrome', CH, 4.81, .97 + i * .07, 0, .03, .024, .96 - i * .02, .01);
    b.box('gloss', BK, 4.8, 1.375, 0, .05, .1, .98); b.box('chrome', CH, 4.8, 1.435, 0, .05, .025, .98); b.box('chrome', CH, 4.8, .92, 0, .05, .04, 1.0);
    for (const s of [-1, 1]) { const fz = s * .92;
      const a = new THREE.Shape(); a.absarc(WB, r, r + .2, .02, Math.PI + .12, false); a.absarc(WB, r, r + .13, Math.PI + .12, .02, true); b.extrude('paint', WH, a, .46, fz, .03);
      const wl = new THREE.Shape(); wl.absarc(WB, r, r + .17, .02, Math.PI, false); wl.lineTo(WB - r - .1, 1.25); wl.lineTo(WB + r + .16, 1.2); b.extrude('paint', WH, wl, .05, s * .72, .01);
      b.add('paint', new THREE.SphereGeometry(.2, 20, 14), WH, { p: [WB + .52, 1.12, s * .86], s: [1.35, .95, .95] }); // farol no para-lama
      b.cyl('chrome', CH, WB + .755, 1.12, s * .86, .15, .05, 'x', 24); b.add('head', new THREE.SphereGeometry(.13, 18, 10, 0, 6.3, 0, 1.2), WH, { p: [WB + .72, 1.12, s * .86], r: [0, 0, -Math.PI / 2], s: [1, .55, 1] });
      b.add(s > 0 ? 'right' : 'left', new THREE.SphereGeometry(.05, 12, 8), WH, { p: [WB + .5, 1.34, s * .9] });
      b.box('paint', WH, 2.72, .66, s * .98, 1.0, .05, .32, .02); b.box('plastic', GR, 2.72, .7, s * .98, .9, .02, .26, 0); b.box('plastic', BK, 2.72, .8, s * .84, 1.0, .3, .03, 0);
      for (const x of [3.18, 2.24]) b.box('plastic', BK, x, 1.32, s * (hw + .008), .012, .7, .01, 0); b.box('chrome', CH, 2.4, 1.5, s * (hw + .03), .16, .03, .03);
      b.box('chrome', CH, 2.7, 1.62, s * (hw + .012), 1.3, .02, .012, 0);
      for (let i = 0; i < 5; i++) b.box('plastic', BK, 3.75 + i * .09, 1.33, s * .775, .03, .2, .02, .005, [0, 0, .2]); }
    b.box('chrome', CH, 4.93, .66, 0, .1, .2, 2.1, .04); for (const z of [-.55, .55]) b.box('chrome', CH, 4.97, .72, z, .08, .36, .07, .03);
    for (const z of [-.5, .1]) b.tube('plastic', BK, [[3.42, wb - .02, z], [3.4, wb + .02, z + .2], [3.37, wb + .04, z + .4]], .008, 8);
    b.box('gloss', BK, Fw - .24, (wb + wt) / 2, 0, .025, wt - wb, .035, 0, [0, 0, .33]); 
    for (const z of [-.6, 0, .6]) b.box('marker', WH, fr - .16, roof - .03, z, .06, .05, .1, .015);
  }
  // chassi
  const rearX = ax3 ? -1.3 : -.95, hx = ax3 ? 0 : .25, hy = 1.24;
  for (const s of [-1, 1]) { b.box('plastic', 0x1c1f22, (rearX + F - .8) / 2, .86, s * .42, F - .8 - rearX, .26, .08, .01);
    b.box('plastic', BK, rearX + .02, .5, s * .92, .02, .55, .6, 0); }
  for (const x of [rearX + .05, .9, 2]) b.box('plastic', 0x1c1f22, x, .86, 0, .1, .2, .84, .01);
  b.box('plastic', 0x24282c, cls ? 3.6 : F - 1.4, .8, 0, 1.6, .5, .7, .1); b.cyl('plastic', 0x24282c, 1.7, .72, 0, .06, 2.4, 'x', 10);
  const axs = ax3 ? [.66, -.66] : [0];
  b.cyl('plastic', 0x24282c, WB, r - .06, 0, .07, 1.7); for (const x of axs) { b.cyl('plastic', 0x24282c, x, r, 0, .1, 1.6); b.add('plastic', new THREE.SphereGeometry(.24, 14, 10), 0x24282c, { p: [x, r, 0] }); }
  for (const x of axs) for (const s of [-1, 1]) { const a = new THREE.Shape(); a.absarc(x, r, r + .1, .25, Math.PI - .25, false); a.absarc(x, r, r + .07, Math.PI - .25, .25, true); b.extrude('plastic', GR, a, .62, s * .92, .008); }
  // quinta roda com rasgo
  { const s = new THREE.Shape(); s.absarc(hx, 0, .46, Math.PI + .28, Math.PI - .28, false); s.lineTo(hx - .06, .06); s.absarc(hx, 0, .06, Math.PI / 2, -Math.PI / 2, true); s.lineTo(hx - .44, -.13);
    b.add('chrome', new THREE.ExtrudeGeometry(s, { depth: .06, bevelSize: .01, bevelThickness: .01, bevelSegments: 1 }), 0x43484d, { p: [0, hy - .02, 0], r: [Math.PI / 2, 0, 0] }); b.box('plastic', 0x24282c, hx, 1.06, 0, .5, .18, .8, .03); }
  // tanques, bateria, escapamento
  const t0 = (ax3 ? .66 : 0) + r + .14, t1 = cls ? 1.95 : WB - r - .3, tl = Math.min(t1 - t0, cls ? 1 : 1.55), tx = t0 + tl / 2 + .05;
  { const h = cls ? .24 : .33; b.cyl('chrome', 0xd5dade, tx, .68, -.86, h, tl, 'x', 28); for (const d of [-.5, -.16, .18, .5]) b.add('chrome', new THREE.TorusGeometry(h + .008, .014, 6, 28), 0x7e858b, { p: [tx + d * tl * .92, .68, -.86], r: [0, Math.PI / 2, 0] }); b.cyl('plastic', BK, tx + tl * .3, .68 + h, -.86, .06, .08, 'y', 14);
    b.box('plastic', GR, tx - tl * .24, .7, .86, tl * .46, .5, .5, .04); b.cyl('chrome', 0xb8bec4, tx + tl * .27, .68, .88, .27, tl * .46, 'x', 24); for (const s of [-1, 1]) b.box('plastic', 0x34393e, tx, .98 + (cls ? -.02 : .05), s * .84, tl, .02, .4, 0); }
  if (S.stack || cls) { const z = cls ? .85 : .95, x = back - .12; b.cyl('chrome', 0xc9cfd4, x, 1.9, z, .075, 1.7, 'y', 18); b.cyl('chrome', CH, x, 2.95, z, .055, .5, 'y', 16); b.tube('chrome', CH, [[x, 3.16, z], [x - .03, 3.26, z], [x - .13, 3.32, z]], .055, 8); }
  // mangueiras espirais atrás da cabine
  if (!cls || interior) [[0xc03028, -.2], [0x2b62b8, 0], [0xd8b428, .2]].forEach(([c, z]) => { const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * 52; p.push([back - .1 - t * .75 + Math.cos(a) * .03, 1.9 - Math.sin(t * 3.1) * .32 - t * .55, z * (1 + t * .3) + Math.sin(a) * .035]); } b.tube('plastic', c, p, .011, 130); });
  b.box('plastic', 0x1c1f22, back - .08, 1.6, 0, .06, .9, .5, .02);
  if (spec.body === 'high') for (const s of [-1, 1]) b.extrude('paint', WH, [[back + .02, 1.2], [back + .02, roof - .35], [back - .42, roof - .5], [back - .42, 1.2]], .04, s * (hw - .05), .012); // aletas laterais
  // traseira
  b.box('plastic', GR, rearX - .03, .72, 0, .08, .16, 2.3, .02);
  for (const s of [-1, 1]) { b.box('tail', WH, rearX - .08, .74, s * .98, .04, .11, .2, .01); b.box(s > 0 ? 'right' : 'left', WH, rearX - .08, .74, s * .8, .04, .11, .12, .01); b.box('rev', WH, rearX - .08, .74, s * .68, .04, .11, .1, .01); }
  // espelhos
  const mirrors = [], mx = cls ? Fw - .3 : Fw - .24, my = E - (cls ? .02 : .03), mz = hw + (cls ? .2 : .26), mw = cls ? .2 : .27, mh = cls ? .3 : .56;
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshStandardMaterial({ color: 0x9fb4c4, roughness: .05, metalness: .9 }));
    const uv = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, 1 - uv.getX(i)); // já espelhado: basta uma câmera olhando para trás
    m.position.set(mx, my, s * mz); const to = V(eye.x - mx, 0, eye.z - s * mz).normalize().add(V(-1, 0, 0)).normalize(), ang = Math.atan2(to.x, to.z); m.rotation.y = ang; m.name = 'mirror'; group.add(m); mirrors.push({ mesh: m, side: s < 0 ? 'left' : 'right' });
    b.box(cls ? 'chrome' : S.bump === 'grey' ? 'plastic' : 'paint', cls ? CH : S.bump === 'grey' ? GR : WH, mx - to.x * .065, my, s * mz - to.z * .065, mw + .05, mh + .06, .11, .045, [0, ang, 0]);
    for (const y of cls ? [my] : [my + mh * .42, my - mh * .42]) b.tube('plastic', BK, [[mx - .06, y, s * (hw - .04)], [mx + .05, y + .02, s * (hw + .08)], [mx + .06, y, s * mz]], .018, 8); }
  // interior
  const cabin = { steering: new THREE.Object3D(), setGauges() {} };
  const iL = L.map((l, i) => ({ ...l, f: l.f - .05, b: l.b + .05, w: l.w - .05, r: Math.max(.05, l.r - .04), y: i === n - 1 ? l.y - .07 : i > n - 4 && i > 4 ? l.y - .05 : l.y }));
  const lo = new THREE.Color(cls ? 0x6b6152 : 0x34373b).getHex(), up = cls ? 0xb9ad94 : 0xa9a69e;
  const Ri = loft(iL, (i, s) => open(i, s) ? null : ['plastic', i < 2 ? lo : i < 4 ? (s < SEG.side + 1 ? 0x3a3d40 : up) : up], b, { flip: true, bottom: true });
  rims(Ro, Ri, open, b, 0x1b1d1f);
  if (interior) { const wx = Fw - lean - .1, dz = eye.z, dt = E - (cls ? .3 : .29);
    b.extrude('plastic', cls ? 0x3b3833 : 0x25282b, [[wx, wb - .05], [ex + .74, dt], [ex + .62, dt - .03], [ex + .58, dt - .2], [ex + .66, dt - .75], [wx, dt - .8]], hw * 2 - .16, 0, .02);
    if (!cls) { b.box('plastic', 0x6d5b45, ex + .592, dt - .115, .5, .03, .035, 1.2, .008); b.box('plastic', 0x1c1e20, ex + .58, dt - .1, -.05, .2, .34, .42, .05, [0, -.28, -.2]);
      for (let i = 0; i < 6; i++) b.box('plastic', i === 2 ? 0xb03a2a : 0x50565b, ex + .475, dt - .165, -.17 + i * .05, .02, .028, .036, .005, [0, -.28, 0]);
      for (const z of [.3, .95]) for (let i = 0; i < 4; i++) b.box('plastic', 0x0f1011, ex + .585, dt - .06 - i * .018, z, .02, .006, .2, 0); }
    // capuz do painel
    { const s = new THREE.Shape(); s.moveTo(-.3, -.11); s.lineTo(-.3, .06); s.quadraticCurveTo(-.28, .105, -.2, .11); s.lineTo(.2, .11); s.quadraticCurveTo(.28, .105, .3, .06); s.lineTo(.3, -.11); const h = new THREE.Path([[-.275, -.1], [.275, -.1], [.275, .05], [.2, .092], [-.2, .092], [-.275, .05]].map(p => new THREE.Vector2(...p))); s.holes.push(h);
      b.add('plastic', new THREE.ExtrudeGeometry(s, { depth: .2, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }), 0x17191b, { p: [ex + .47, E - .272, dz], r: [0, Math.PI / 2, 0] }); }
    const cx = ex + .555, cy = E - .305, tilt = .3, upv = V(Math.sin(tilt), Math.cos(tilt), 0), rt = V(0, 0, 1);
    const CW = 1024, CHh = 512; let last = '';
    const dial = (g, x, y, R, max, step, lab, red) => { g.fillStyle = '#0b0d10'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = cls ? '#c8c0a8' : '#7d8790'; g.lineWidth = 5; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; const N = max / step * 2; for (let i = 0; i <= N; i++) { const t = i / N, a = Math.PI * (.75 + 1.5 * t), big = i % 2 === 0; g.strokeStyle = red && t > red ? '#ff4a35' : '#f0f2f4'; g.lineWidth = big ? 5 : 2; g.beginPath(); g.moveTo(x + Math.cos(a) * R * .92, y + Math.sin(a) * R * .92); g.lineTo(x + Math.cos(a) * R * (big ? .78 : .84), y + Math.sin(a) * R * (big ? .78 : .84)); g.stroke(); if (big) { g.fillStyle = '#f0f2f4'; g.font = `700 ${R * .17}px Arial`; g.fillText(String(i / 2 * step), x + Math.cos(a) * R * .6, y + Math.sin(a) * R * .6); } } g.fillStyle = '#9fb0bd'; g.font = `700 ${R * .14}px Arial`; g.fillText(lab, x, y + R * .42); };
    const st = { speed: 0, rpm: 0, fuel: 1, gear: 'N', hour: 8, odo: 0, warn: '' };
    const draw = g => { g.fillStyle = '#07090b'; g.fillRect(0, 0, 1024, 340); dial(g, 190, 175, 155, 140, 20, 'km/h'); dial(g, 834, 175, 155, cls ? 35 : 25, 5, 'rpm x100', cls ? .8 : .78); dial(g, 512, 90, 74, 2, 1, 'comb.');
      g.fillStyle = '#07090b'; g.fillRect(455, 25, 114, 40); g.fillStyle = '#0b0d10'; g.fillRect(438, 70, 38, 60); g.fillRect(548, 70, 38, 60); g.fillStyle = '#f0f2f4'; g.font = '700 22px Arial'; g.fillText('E', 470, 122); g.fillText('F', 554, 122);
      const hh = Math.floor(st.hour), mm = Math.floor(st.hour % 1 * 60), T = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      g.fillStyle = cls ? '#20251c' : '#0c2030'; g.fillRect(372, 178, 280, 140); g.fillStyle = cls ? '#d8e6a8' : '#d6f1ff'; g.textAlign = 'center'; g.font = '900 66px Arial'; g.fillText(String(st.gear), 440, 226); g.font = '700 40px Arial'; g.fillText(T, 572, 216); g.font = '700 24px Arial'; g.fillText(Math.floor(st.odo).toLocaleString('pt-BR') + ' km', 512, 268); if (st.warn) { g.fillStyle = '#ff5b3c'; g.font = '700 20px Arial'; g.fillText(st.warn === true ? 'ATENÇÃO' : String(st.warn).slice(0, 24), 512, 302); }
      g.fillStyle = '#0a1a26'; g.fillRect(0, 344, 420, 168); g.fillStyle = '#12405e'; g.fillRect(0, 344, 420, 34); g.fillStyle = '#e8f6ff'; g.textAlign = 'left'; g.font = '700 22px Arial'; g.fillText(BRANDS[spec.brand].name, 12, 362); g.font = '900 60px Arial'; g.fillText(T, 16, 426); g.font = '700 26px Arial'; g.fillStyle = '#8fd0f5'; g.fillText(`${Math.round(st.fuel * 100)}% diesel`, 16, 484); g.fillText(`${Math.round(st.speed)} km/h`, 250, 426); };
    const tex = canvasTex(CW, CHh, draw); const mk = (c, w, h, px, u = upv, rr = rt) => ({ c, r: rr, u, w, h, px });
    const qs = [mk(V(cx, cy, dz), .51, .17, [0, 0, 1024, 340])]; if (!cls) { const rr = V(Math.sin(.28), 0, Math.cos(.28)); qs.push(mk(V(ex + .4715, dt - .005, -.05), .3, .12, [0, 344, 420, 168], V(0, 1, 0).applyAxisAngle(V(0, 0, 1), -.19), rr)); }
    const face2 = new THREE.Mesh(quads(qs, CW, CHh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face2.name = 'cluster'; group.add(face2);
    const nMat = new THREE.MeshBasicMaterial({ color: 0xff4a2c }), needle = (u, v, len) => { const g = new THREE.BoxGeometry(len, .005, .002); g.translate(len * .4, 0, 0); const o = new THREE.Object3D(), m = new THREE.Mesh(g, nMat); o.position.set(cx, cy, dz).addScaledVector(rt, (u / 1024 - .5) * .51).addScaledVector(upv, (.5 - v / 340) * .17).addScaledVector(rt.clone().cross(upv), .004);
      o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, upv, rt.clone().cross(upv))); o.add(m); group.add(o); return t => m.rotation.z = -Math.PI * (.75 + 1.5 * Math.min(1.03, Math.max(0, t))); };
    const n1 = needle(190, 175, .075), n2 = needle(834, 175, .075), n3 = needle(512, 90, .034);
    cabin.setGauges = o => { for (const k in o) if (o[k] !== undefined) st[k] = o[k]; n1(st.speed / 140); n2(st.rpm / (cls ? 3500 : 2500)); n3(st.fuel); const k = [st.gear, Math.floor(st.hour * 60), Math.floor(st.odo), Math.round(st.fuel * 100), Math.round(st.speed / 2), st.warn].join(); if (k !== last) { last = k; draw(tex.ctx); tex.needsUpdate = true; } }; cabin.setGauges({});
    // volante
    const sb = new Bag(), R = cls ? .235 : .225; sb.add('plastic', new THREE.TorusGeometry(R, .016, 10, 44), cls ? 0x1a1816 : 0x17181a); sb.cyl('plastic', 0x222528, 0, 0, -.01, .07, .05, 'z', 20); sb.cyl('plastic', 0x4a5055, 0, 0, .018, .045, .012, 'z', 20);
    for (const a of cls ? [.0, Math.PI, -Math.PI / 2] : [.12, Math.PI - .12, -Math.PI / 2 - .35, -Math.PI / 2 + .35]) sb.box('plastic', cls ? 0x1f1d1b : 0x2a2d30, Math.cos(a) * R * .55, Math.sin(a) * R * .55, -.004, R * .95, cls ? .022 : .034, .014, .006, [0, 0, a]);
    const sm = new THREE.Mesh(sb.geo('plastic'), MAT.plastic), col = new THREE.Object3D(); col.position.set(ex + .33, E - .49, dz); col.rotation.set(0, -Math.PI / 2, 0); const til = new THREE.Object3D(); til.rotation.x = -.55; cabin.steering.add(sm); til.add(cabin.steering); col.add(til); group.add(col);
    b.tube('plastic', BK, [[ex + .34, E - .57, dz], [ex + .62, E - .72, dz]], .035, 4); for (const s of [-1, 1]) b.tube('plastic', BK, [[ex + .4, E - .6, dz], [ex + .39, E - .58, dz + s * .2]], .008, 4);
    // bancos, cama, câmbio
    for (const z of [dz, -dz + .03]) { const c = cls ? 0x5a3524 : 0x3d4247, c2 = cls ? 0x6d452f : 0x5b6167, sx = ex - .12; b.box('plastic', c, sx, E - .72, z, .5, .14, .5, .06); b.box('plastic', c, sx - .27, E - .38, z, .13, .66, .48, .06, [0, 0, .12]); b.box('plastic', c2, sx - .21, E - .4, z, .05, .5, .28, .02, [0, 0, .12]); b.box('plastic', c, sx - .33, E + .02, z, .1, .18, .28, .04); b.box('plastic', BK, sx, E - .92, z, .36, .3, .36, .03); if (!cls) b.box('plastic', c2, sx - .02, E - .5, z + (z < 0 ? .29 : -.29), .34, .05, .06, .02); }
    if (!cls && spec.body !== 'flat') { b.box('plastic', 0x4b5258, back + .4, E - .75, 0, .62, .2, 2.2, .06); b.box('plastic', 0x8a4a34, back + .42, E - .63, .5, .5, .06, 1.0, .03); }
    if (cls || spec.body === 'flat') { b.tube('chrome', 0x9aa0a6, [[ex + .5, base + .05, 0], [ex + .42, E - .8, -.04], [ex + .36, E - .56, -.08]], .012, 8); b.add('plastic', new THREE.SphereGeometry(.035, 12, 8), 0x111111, { p: [ex + .36, E - .54, -.08] }); }
    // portas
    for (const s of [-1, 1]) { const z = s * (hw - .085); b.box('plastic', cls ? 0x7a6f5c : 0x4a4e52, ex + .2, wb - .2, z, .8, .06, .08, .025); b.box('chrome', 0xb0b6bb, ex + .42, wb - .12, z, .12, .025, .03, .008); b.box('plastic', 0x1d1f21, ex + .3, wb - .5, z, .6, .24, .05, .02); }
    // quebra-sol, prateleira, flâmulas e terço
    const tx2 = frontX(iL, wt, 0); for (const z of [-.56, .56]) b.box('plastic', cls ? 0xa59a82 : 0x55585b, tx2 - .11, wt + .0, z * (cls ? .85 : 1), .16, .018, .8, .008, [0, 0, .5]);
    if (spec.body === 'high') { b.box('plastic', 0x5d6063, tx2 - .2, wt + .28, 0, .3, .05, 2.2, .02); b.box('plastic', 0x44474a, tx2 - .33, wt + .36, 0, .03, .16, 2.2, .01); b.box('plastic', BK, tx2 - .35, wt + .18, -.1, .04, .07, .22, .01); }
    const px = tx2 - .06; b.tube('plastic', 0xe8e2d0, [[px, wt - .02, -.9 * hw / 1.24], [px, wt - .07, 0], [px, wt - .02, .9 * hw / 1.24]], .004, 12);
    for (let i = 0; i < 9; i++) { const z = (-.72 + i * .18) * hw / 1.24, y = wt - .065 + (z * z) * .05, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([px, y, z - .035, px, y - .075, z, px, y, z + .035], 3)); g.computeVertexNormals(); b.add('plastic', g, [0x1f8a43, 0xf0c21d, 0x2457a8][i % 3]); }
    const rz = .08, bead = new THREE.SphereGeometry(.0095, 6, 5); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; b.add('plastic', bead, 0x7a4522, { p: [px - .03, wt - .17 + Math.cos(a) * .1, rz + Math.sin(a) * .035] }); } for (let i = 0; i < 4; i++) b.add('plastic', bead, 0x7a4522, { p: [px - .03, wt - .285 - i * .018, rz] }); b.box('plastic', 0xd2b25c, px - .03, wt - .385, rz, .008, .07, .01, 0); b.box('plastic', 0xd2b25c, px - .03, wt - .37, rz, .008, .01, .042, 0);
  }
  // letreiros num atlas
  const paint = paintMat(color); if (paint.color.getHSL({}).l > .8) paint.roughness = .42;
  const atlas = canvasTex(1024, 1024, () => {}), drawAtlas = hex => { const g = atlas.ctx, dk = lum(hex) > .35; g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; const on = dk ? '#15181b' : '#f6f7f8';
    g.fillStyle = info.dark ? on : '#eef1f3'; g.save(); g.translate(512, 100); g.scale(1.15, 1); fit(g, BRANDS[spec.brand].name.toUpperCase(), 0, 0, 860, 170, 'Arial Black, Arial'); g.restore();
    g.fillStyle = on; fit(g, spec.name, 512, 290, 980, 130, 'Arial', 'italic 900'); fit(g, company, 512, 450, 1000, 110, 'Georgia, serif', '700');
    plate(g, 10, 560, 400, 130, pl); g.textAlign = 'center'; g.fillStyle = '#e9c451'; if (info.v8) fit(g, 'V8', 620, 625, 200, 120, 'Arial', 'italic 900'); g.fillStyle = '#eef1f3'; fit(g, spec.name, 512, 780, 980, 120, 'Arial', 'italic 900'); atlas.needsUpdate = true; };
  drawAtlas(color); const Q = [], add = (c, r2, u, w, h, px) => Q.push({ c, r: r2, u, w, h, px }), fxr = V(0, 0, -1), Y = V(0, 1, 0);
  if (cls) { add(V(4.832, 1.375, 0), fxr, Y, .8, .13, [0, 0, 1024, 200]); for (const s of [-1, 1]) add(V(4.0, 1.5, s * .765), V(s, 0, 0), Y, .5, .085, [0, 210, 1024, 160]); add(V(4.99, .66, 0), fxr, Y, .4, .13, [10, 560, 400, 130]); }
  else { const [ny, nh] = info.name, slope = V((frontX(all, ny + .1, 0) - frontX(all, ny - .1, 0)) / .2, 1, 0).normalize(); add(V(frontX(all, ny, 0) + .045, ny, 0), fxr, slope, nh * 7.4, nh * 1.5, [0, 0, 1024, 200]); add(V(frontX(all, info.model, .5) + .075, info.model, -.5), fxr, Y, .42, .07, [0, 710, 1024, 140]); add(V(frontX(all, .52, 0) + .055, .5, 0), fxr, Y, .4, .13, [10, 560, 400, 130]); if (info.v8) add(V(frontX(all, 1.15, -.6) + .075, 1.15, .62), fxr, Y, .26, .16, [520, 560, 200, 130]); }
  for (const s of [-1, 1]) { const r2 = V(s, 0, 0); if (cls) add(V(2.72, 1.4, s * (hw + .014)), r2, Y, .8, .1, [0, 390, 1024, 120]); else { add(V(Fw - .95, base + (wb - base) * .5, s * (hw + .02)), r2, Y, .95, .13, [0, 390, 1024, 120]); if (spec.body !== 'flat') add(V(back + .42, wb + .12, s * (hw + .012)), r2, Y, .62, .1, [0, 210, 1024, 160]); } }
  add(V(rearX - .085, .74, 0), V(0, 0, 1), Y, .4, .13, [10, 560, 400, 130]);
  const dec = new THREE.Mesh(quads(Q, 1024, 1024), new THREE.MeshStandardMaterial({ map: atlas, transparent: true, alphaTest: .25, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2 })); dec.name = 'letreiro'; group.add(dec);
  const mats = { paint, head: lamp(0xeaf2f8, 0xfff1d0), tail: lamp(0x8f1410, 0xff0602), left: lamp(0xd9781a, 0xff8a00), right: lamp(0xd9781a, 0xff8a00), rev: lamp(0xe8e8e8, 0xffffff), glass: MAT.glass };
  b.build(group, mats);
  mkWheel(group, wheels, WB, -(cls ? .92 : 1.03), r, cls ? .24 : .31, 'front', true); mkWheel(group, wheels, WB, cls ? .92 : 1.03, r, cls ? .24 : .31, 'front', true);
  for (const x of axs) for (const s of [-1, 1]) mkWheel(group, wheels, x, s * .92, r, .27, 'dual');
  const marker = MAT.marker;
  return { group, wheels, eye, cabin, mirrors, hitch: V(hx, hy, 0), dims: { front: F + (cls ? .15 : .03), rear: -rearX + .1, width: 2.5, height: roof + (spec.body === 'mid' ? .42 : 0) }, axleFront: WB, axleRear: 0,
    setLights({ low, high, brake, left, right, reverse, park } = {}) { mats.head.emissiveIntensity = high ? 5 : low ? 2.8 : park ? .7 : 0; mats.tail.emissiveIntensity = brake ? 3.2 : low || high || park ? .8 : 0; mats.left.emissiveIntensity = left ? 3 : 0; mats.right.emissiveIntensity = right ? 3 : 0; mats.rev.emissiveIntensity = reverse ? 2.5 : 0; marker.emissiveIntensity = .9; },
    setColor(hex) { paint.color.set(hex); drawAtlas(hex); } };
}
