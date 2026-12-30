// Ferramentas de geometria: saco de malhas por material, casca em seções (loft) e materiais compartilhados.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = o => new THREE.MeshStandardMaterial(o);
export const MAT = {
  plastic: std({ vertexColors: true, roughness: .72, metalness: .05, side: THREE.DoubleSide }),
  gloss: std({ vertexColors: true, roughness: .22, metalness: .25 }),
  chrome: std({ vertexColors: true, roughness: .16, metalness: .88 }),
  wheel: std({ vertexColors: true, roughness: .5, metalness: .3 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1216, roughness: .04, metalness: .1, transparent: true, opacity: .58, clearcoat: 1, depthWrite: false }),
  marker: std({ color: 0xff9a2a, emissive: 0xff7a10, emissiveIntensity: .7, roughness: .4 }),
};
export const paintMat = color => new THREE.MeshPhysicalMaterial({ color, roughness: .36, metalness: .12, clearcoat: 1, clearcoatRoughness: .06 });
export const lamp = (color, emissive) => std({ color, emissive, emissiveIntensity: 0, roughness: .18, metalness: .1 });

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export class Bag {
  constructor() { this.k = {}; }
  // o: p posição, r rotação, s escala
  add(key, geo, color = 0xffffff, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.morphAttributes = {}; g.clearGroups();
    if (o.p || o.r || o.s) { const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s || [1, 1, 1];
      g.applyMatrix4(_m.compose(V(...p), _q.setFromEuler(_e.set(...r)), V(...s))); }
    _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (this.k[key] ||= []).push(g); return this;
  }
  box(key, color, x, y, z, w, h, d, rad = .02, r) { const m = Math.min(w, h, d); rad = Math.min(rad, m * .49);
    return this.add(key, rad > .004 ? new RoundedBoxGeometry(w, h, d, m > .15 ? 2 : 1, rad) : new THREE.BoxGeometry(w, h, d), color, { p: [x, y, z], r }); }
  // cilindro com eixo 'x' | 'y' | 'z'
  cyl(key, color, x, y, z, rad, len, axis = 'z', seg = 20, rad2 = rad) {
    return this.add(key, new THREE.CylinderGeometry(rad2, rad, len, seg), color, { p: [x, y, z], r: axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0] }); }
  tube(key, color, pts, rad = .02, seg = 16) { return this.add(key, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, rad, 6), color); }
  extrude(key, color, pts, depth, z, bevel = .015, holes) { // perfil em XY extrudado em Z, centrado em z
    const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); if (holes) s.holes = holes;
    const d = Math.max(.001, depth - bevel * 2);
    return this.add(key, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 14 }), color, { p: [0, 0, z - d / 2] }); }
  geo(key) { return this.k[key] && mergeGeometries(this.k[key]); }
  build(group, mats, noShadow = ['glass', 'marker']) { const out = {};
    for (const key in this.k) { const m = new THREE.Mesh(this.geo(key), mats[key] || MAT[key]); m.name = key; m.castShadow = !noShadow.includes(key); m.receiveShadow = key !== 'glass'; group.add(m); out[key] = m; }
    return out; }
}
// Casca: níveis {y,f,b,w,r,bow,rb,s:[x...]} de baixo para cima. classify(i, seg) -> [chave, cor] | null (abertura)
const NF = 4, NA = 5, NB = 3;
export const SEG = { front: NF, arc: NF + NA, side: NF + NA };
function ring(L) { const { y, f, b, w, r = .15, bow = 0, rb = .08, s = [] } = L, h = [];
  for (let k = 0; k <= NF; k++) { const z = k / NF * (w - r); h.push([f - bow * (k / NF) ** 2, y, z]); }
  for (let k = 1; k <= NA; k++) { const a = k / NA * Math.PI / 2; h.push([f - bow - r + r * Math.cos(a), y, w - r + r * Math.sin(a)]); }
  for (const x of s) h.push([x, y, w]);
  for (let k = 0; k <= NB; k++) { const a = k / NB * Math.PI / 2; h.push([b + rb - rb * Math.sin(a), y, w - rb + rb * Math.cos(a)]); }
  h.push([b, y, 0]);
  const M = h.length, out = h.slice(); for (let k = M - 2; k > 0; k--) out.push([h[k][0], y, -h[k][2]]);
  return { pts: out, M }; }
export function loft(levels, classify, bag, { cap = true, flip = false, bottom = false } = {}) {
  const R = levels.map(ring), N = R[0].pts.length, M = R[0].M, pos = [], idx = [], parts = {};
  R.forEach(r => r.pts.forEach(p => pos.push(...p)));
  const tri = (key, a, b, c) => { const t = flip ? [a, c, b] : [a, b, c]; idx.push(...t); (parts[key] ||= []).push(...t); };
  const segOf = j => j < M - 1 ? j : N - 1 - j;
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const c = classify(i, segOf(j), j >= M - 1); if (!c) continue;
    const k = c.join('|'), a = i * N + j, b = i * N + (j + 1) % N, d = a + N, e = b + N; tri(k, a, d, e); tri(k, a, e, b); }
  const fan = (i, up) => { const L = levels[i], ci = pos.length / 3, c = classify(up ? i - 1 : 0, 0) || classify(up ? i - 1 : 0, N / 2 - 1) || ['plastic', 0x333333]; pos.push((L.f + L.b) / 2, L.y + (up ? .02 : 0), 0);
    for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; up ? tri(c.join('|'), a, ci, b) : tri(c.join('|'), a, b, ci); } };
  if (cap) fan(R.length - 1, true); if (bottom) fan(0, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  for (const k in parts) { const [key, col] = k.split('|'), p = g.clone(); p.setIndex(parts[k]); bag.add(key, p, +col); }
  return R; }
// moldura entre a casca de fora e a de dentro nas aberturas
export function rims(Ro, Ri, open, bag, color) { const N = Ro[0].pts.length, M = Ro[0].M, pos = [], n = Ro.length - 1, segOf = j => j < M - 1 ? j : N - 1 - j;
  const q = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), O = (i, j) => i >= 0 && i < n && open(i, segOf((j + N) % N));
  for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { if (!O(i, j)) continue; const k = (j + 1) % N;
    if (!O(i - 1, j)) q(Ro[i].pts[j], Ro[i].pts[k], Ri[i].pts[k], Ri[i].pts[j]);
    if (!O(i + 1, j)) q(Ro[i + 1].pts[j], Ro[i + 1].pts[k], Ri[i + 1].pts[k], Ri[i + 1].pts[j]);
    if (!O(i, j - 1)) q(Ro[i].pts[j], Ro[i + 1].pts[j], Ri[i + 1].pts[j], Ri[i].pts[j]);
    if (!O(i, j + 1)) q(Ro[i].pts[k], Ro[i + 1].pts[k], Ri[i + 1].pts[k], Ri[i].pts[k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); bag.add('plastic', g, color); }
export function frontX(levels, y, z) { let i = 0; while (i < levels.length - 2 && levels[i + 1].y < y) i++;
  const A = levels[i], B = levels[i + 1], t = Math.min(1, Math.max(0, (y - A.y) / (B.y - A.y || 1))), l = k => (A[k] || 0) + ((B[k] || 0) - (A[k] || 0)) * t;
  const f = l('f'), w = l('w'), r = l('r'), bow = l('bow'), a = Math.abs(z), e = w - r;
  if (a <= e) return f - bow * (a / e) ** 2; const u = Math.min(r, a - e); return f - bow - r + Math.sqrt(Math.max(0, r * r - u * u)); }
// placa curva colada na frente: borda inferior y0 de z0[0] a z0[1], superior y1 de z1[0] a z1[1], saliência d
export function patch(bag, levels, key, color, y0, y1, z0, z1, d = .03, mirror = true) {
  const one = s => { const nx = 14, ny = Math.max(2, Math.ceil((y1 - y0) / .12)), pos = [], idx = [];
    const at = (i, j, dd) => { const v = j / ny, u = i / nx, a = z0[0] + (z0[1] - z0[0]) * u, b = z1[0] + (z1[1] - z1[0]) * u, z = (a + (b - a) * v) * s, y = y0 + (y1 - y0) * v; const out = Math.abs(z) > 1.12 ? 1 : 1;
      const x0 = frontX(levels, y, z), nz = (frontX(levels, y, z + .01) - frontX(levels, y, z - .01)) / -.02, l = Math.hypot(1, nz) || 1; return [x0 + dd / l * out, y, z + dd * nz / l]; };
    const W = nx + 1; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(...at(i, j, d));
    const T = (a, b, c) => s > 0 ? idx.push(a, b, c) : idx.push(a, c, b);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * W + i, b = a + 1, c = a + W, e = c + 1; T(a, c, e); T(a, e, b); }
    const wall = (list) => { const o = pos.length / 3; list.forEach(([i, j]) => { pos.push(...at(i, j, d), ...at(i, j, -.03)); }); for (let k = 0; k < list.length - 1; k++) { const a = o + k * 2; T(a, a + 3, a + 1); T(a, a + 2, a + 3); } };
    const A = [...Array(W).keys()], B = [...Array(ny + 1).keys()];
    wall(A.map(i => [i, ny])); wall(A.map(i => [nx - i, 0])); wall(B.map(j => [0, j])); wall(B.map(j => [nx, ny - j]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); bag.add(key === 'ind' ? (s > 0 ? 'right' : 'left') : key, g, color); };
  one(1); if (mirror && z0[0] >= 0) one(-1); }
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.ctx = g; return t; }
export function fit(g, txt, x, y, maxW, px, font = 'Arial', weight = '900') { g.font = `${weight} ${px}px ${font}`; const w = g.measureText(txt).width; if (w > maxW) g.font = `${weight} ${px * maxW / w}px ${font}`; g.fillText(txt, x, y); return Math.min(w, maxW); }
// quadros com UV num atlas: center, largura (dir), altura (up), uv em pixels
export function quads(list, W, H) { const pos = [], uv = [], nor = [], idx = [];
  for (const { c, r, u, w, h, px } of list) { const n = r.clone().cross(u), o = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = c.clone().addScaledVector(r, a * w / 2).addScaledVector(u, b * h / 2); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push((a < 0 ? px[0] : px[0] + px[2]) / W, 1 - (b > 0 ? px[1] : px[1] + px[3]) / H); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
export function plate(g, x, y, w, h, txt) { g.fillStyle = '#f4f4f0'; g.fillRect(x, y, w, h); g.fillStyle = '#123a94'; g.fillRect(x, y, w, h * .24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, 'BRASIL', x + w / 2, y + h * .13, w * .5, h * .18, 'Arial', '700'); g.fillStyle = '#111'; fit(g, txt, x + w / 2, y + h * .64, w * .9, h * .66, 'Arial Narrow, Arial'); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(x + 1, y + 1, w - 2, h - 2); }
let wheelCache = {};
// roda (eixo Z, face externa para +Z)
export function wheelGeo(r, w, kind = 'front') { const id = r + kind + w; if (wheelCache[id]) return wheelCache[id];
  const b = new Bag(), dual = kind === 'dual', tire = (zc) => { const h = w / 2, ri = r * .57, p = [[ri, -h * .8], [r * .8, -h], [r * .95, -h * .92], [r, -h * .72]]; for (const g of [-.36, 0, .36]) p.push([r, (g - .07) * w], [r * .975, (g - .06) * w], [r * .975, (g + .06) * w], [r, (g + .07) * w]);
    p.push([r, h * .72], [r * .95, h * .92], [r * .8, h], [ri, h * .8]); b.add('wheel', new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 30), 0x17181a, { r: [Math.PI / 2, 0, 0], p: [0, 0, zc] }); };
  const zo = dual ? w * .56 : 0; tire(zo); if (dual) tire(-zo);
  const lathe = (pts, c) => b.add('wheel', new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 26), c, { r: [Math.PI / 2, 0, 0], p: [0, 0, zo] });
  const f = w / 2, R = r * .59, dish = dual ? -.3 * w : .3 * w, rim = 0xbfc5cb;
  lathe([[R, f * .84], [R * .95, f * .88], [R * .88, f * .6], [R * .84, dish], [R * .36, dish + (dual ? .02 : .03)]], rim); lathe([[R * .84, -f * .8], [R, -f * .8]], 0x555a5f); lathe([[R * .84, dish - .02], [R * .84, -f * .8]], 0x555a5f);
  lathe([[R * .38, dish], [R * .36, dish + (dual ? .2 : .07)], [R * .27, dish + (dual ? .24 : .1)], [0.001, dish + (dual ? .25 : .11)]], 0x8d949a);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.cyl('wheel', 0xe4e8ea, Math.cos(a) * R * .52, Math.sin(a) * R * .52, zo + dish + .03, .018, .05, 'z', 6); b.cyl('wheel', 0x1a1b1d, Math.cos(a + .31) * R * .7, Math.sin(a + .31) * R * .7, zo + dish + .004, r * .055, .02, 'z', 8); }
  return wheelCache[id] = b.geo('wheel'); }
export function mkWheel(group, wheels, x, z, r, w, kind, steer = false, mat = MAT.wheel) { const obj = new THREE.Group(), spin = new THREE.Object3D(), m = new THREE.Mesh(wheelGeo(r, w, kind), mat); if (z < 0) m.rotation.y = Math.PI; m.castShadow = true; m.receiveShadow = true; spin.add(m); obj.add(spin); obj.userData.spin = spin; obj.position.set(x, r, z); group.add(obj); wheels.push({ obj, steer, r }); }
