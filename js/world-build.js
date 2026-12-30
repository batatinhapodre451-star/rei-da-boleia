// Acumulador de geometria mesclada por material. Dono: agente MUNDO.
import * as THREE from 'three';
const _c = new THREE.Color(), cache = new Map();
export const rgb = c => { if (Array.isArray(c)) return c; let r = cache.get(c); if (!r) { _c.set(c); cache.set(c, r = [_c.r, _c.g, _c.b]); } return r; };
export class Batch {
  constructor(world) { this.w = world; this.m = {}; this.solids = []; this.lamps = []; this.trees = []; this.extra = []; this.frame(0, 0, 0, 0, 1); }
  frame(x, y, z, h, side = 1) { this.fx = x; this.fy = y; this.fz = z; this.fh = h; this.s = side; this.cos = Math.cos(h); this.sin = Math.sin(h); return this; }
  P(u, y, v) { v *= this.s; return [this.fx + this.cos * u - this.sin * v, this.fy + y, this.fz + this.sin * u + this.cos * v]; }
  buf(k) { return this.m[k] ||= { p: [], n: [], c: [], u: [], i: [] }; }
  // quatro cantos no sentido anti-horário visto de frente
  quad(k, a, b, c, d, col, uv = [0, 0, 1, 1], nn) {
    const o = this.buf(k), q = o.p.length / 3, r = rgb(col); let n = nn; if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const L = Math.hypot(...n) || 1; n = [n[0] / L, n[1] / L, n[2] / L]; }
    o.p.push(...a, ...b, ...c, ...d); o.n.push(...n, ...n, ...n, ...n); o.c.push(...r, ...r, ...r, ...r); o.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); o.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  // caixa: centro (u,v), base y, meias-medidas hx,hz, altura h, giro local
  box(k, u, y, v, hx, h, hz, col, { rot = 0, uv = 0, bottom = false, top = true, topMat, topCol, solid = false } = {}) {
    const [cx, cy, cz] = this.P(u, y, v), a = this.fh + rot * this.s, C = Math.cos(a), S = Math.sin(a), p = (i, j, t) => [cx + C * i * hx - S * j * hz, cy + t * h, cz + S * i * hx + C * j * hz];
    const f = (i, j, i2, j2, L) => this.quad(k, p(i, j, 0), p(i2, j2, 0), p(i2, j2, 1), p(i, j, 1), col, uv ? [0, 0, Math.max(1, Math.round(L * 2 / 3.2)) / 8, Math.round(h / 3.2) / 8] : undefined);
    f(-1, 1, 1, 1, hx); f(1, 1, 1, -1, hz); f(1, -1, -1, -1, hx); f(-1, -1, -1, 1, hz);
    if (top) this.quad(topMat || k, p(-1, 1, 1), p(1, 1, 1), p(1, -1, 1), p(-1, -1, 1), topCol || col, undefined, [0, 1, 0]);
    if (bottom) this.quad(k, p(-1, -1, 0), p(1, -1, 0), p(1, 1, 0), p(-1, 1, 0), col, undefined, [0, -1, 0]);
    if (solid) this.solid(u, v, hx, hz, rot);
  }
  solid(u, v, hx, hz, rot = 0) { const [x, , z] = this.P(u, 0, v); this.solids.push({ x, z, hx, hz, rot: this.fh + rot * this.s }); }
  // telhado de duas águas, cumeeira no eixo u
  gable(k, u, y, v, hx, h, hz, col, rot = 0, wall = col) { const [cx, cy, cz] = this.P(u, y, v), a = this.fh + rot * this.s, C = Math.cos(a), S = Math.sin(a), p = (i, j, t) => [cx + C * i * hx - S * j * hz, cy + t * h, cz + S * i * hx + C * j * hz]; this.quad(k, p(-1, 1, 0), p(1, 1, 0), p(1, 0, 1), p(-1, 0, 1), col, [0, 0, hx, 1]); this.quad(k, p(1, -1, 0), p(-1, -1, 0), p(-1, 0, 1), p(1, 0, 1), col, [0, 0, hx, 1]); for (const s of [1, -1]) { const A = p(s * .94, s, 0), B = p(s * .94, -s, 0), T = p(s * .94, 0, 1); this.quad('solid', A, B, T, T, wall, undefined, [C * s, 0, S * s]); } }
  cyl(k, u, y, v, r0, r1, h, col, n = 8, cap = true) { const [cx, cy, cz] = this.P(u, y, v), o = this.buf(k), c = rgb(col), q = o.p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, C = Math.cos(a), S = Math.sin(a); o.p.push(cx + C * r0, cy, cz + S * r0, cx + C * r1, cy + h, cz + S * r1); o.n.push(C, 0, S, C, 0, S); o.c.push(...c, ...c); o.u.push(i / n, 0, i / n, 1); } for (let i = 0; i < n; i++) { const a = q + i * 2; o.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } if (cap && r1 > .02) this.disc(k, u, y + h, v, r1, col, n); }
  disc(k, u, y, v, r, col, n = 24, uvs = .1) { const [cx, cy, cz] = this.P(u, y, v), o = this.buf(k), c = rgb(col), q = o.p.length / 3; o.p.push(cx, cy, cz); o.n.push(0, 1, 0); o.c.push(...c); o.u.push(cx * uvs, cz * uvs); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; o.p.push(x, cy, z); o.n.push(0, 1, 0); o.c.push(...c); o.u.push(x * uvs, z * uvs); if (i) o.i.push(q, q + i + 1, q + i); } }
  // chão retangular com uv em metros
  floor(k, u, y, v, hx, hz, col, uvs = .1, rot = 0) { const [cx, cy, cz] = this.P(u, y, v), a = this.fh + rot * this.s, C = Math.cos(a), S = Math.sin(a), p = (i, j) => [cx + C * i * hx - S * j * hz, cy, cz + S * i * hx + C * j * hz]; this.quad(k, p(-1, 1), p(1, 1), p(1, -1), p(-1, -1), col, uvs ? [0, 0, hx * 2 * uvs, hz * 2 * uvs] : undefined, [0, 1, 0]); }
  // placa virada para o rumo LOCAL dir (já considerando espelhamento)
  sign(k, u, y, v, w, h, dir, uv, col = '#fff', back = true) { const [cx, cy, cz] = this.P(u, y, v), lx = Math.cos(dir), lz = Math.sin(dir) * this.s, nx = this.cos * lx - this.sin * lz, nz = this.sin * lx + this.cos * lz, rx = nz, rz = -nx, p = (i, j, o) => [cx + rx * i * w / 2 + nx * o, cy + j * h, cz + rz * i * w / 2 + nz * o]; this.quad(k, p(-1, 0, .15), p(1, 0, .15), p(1, 1, .15), p(-1, 1, .15), col, uv, [nx, 0, nz]); if (back) this.quad('solid', p(1, 0, 0), p(-1, 0, 0), p(-1, 1, 0), p(1, 1, 0), '#777a7c', undefined, [-nx, 0, -nz]); }
  // tubo reto entre dois pontos do mundo
  beam(k, a, b, w, h, col) { const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, rx = -dz / L * w, rz = dx / L * w, q = (p, i, j) => [p[0] + rx * i, p[1] + h * j, p[2] + rz * i]; this.quad(k, q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1), col); this.quad(k, q(b, -1, -1), q(a, -1, -1), q(a, -1, 1), q(b, -1, 1), col); this.quad(k, q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1), col); }
  line(a, b) { (this.wires ||= []).push(...a, ...b); }
  lamp(u, v, y, r = 11) { const p = this.P(u, y, v); this.lamps.push(new THREE.Vector3(...p)); this.floor('pool', u, .06, v, r, r, '#fff', 0); }
  post(u, v, dir, h = 9, arm = 2.4) { this.cyl('solid', u, 0, v, .11, .07, h, '#8b8f91', 6, false); const du = Math.cos(dir) * arm, dv = Math.sin(dir) * arm; this.beam('solid', this.P(u, h, v), this.P(u + du, h + .25, v + dv), .05, .05, '#8b8f91'); this.box('glow', u + du, h + .12, v + dv, .45, .14, .17, '#ffd9a0', { rot: dir, bottom: true }); this.lamp(u + du, v + dv, h, 17); this.solid(u, v, .16, .16); }
  finish(shadow = true) {
    const g = new THREE.Group(), M = this.w.mat;
    for (const k in this.m) { const o = this.m[k]; if (!o.i.length) continue; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); G.setIndex(o.i); const flat = ['pool', 'asph', 'conc', 'street', 'paint', 'hub', 'grassp', 'dual', 'simple', 'simpleB', 'avenue'].includes(k), m = new THREE.Mesh(G, typeof M[k] === 'object' ? M[k] : k); m.castShadow = shadow && !flat && k !== 'glow'; m.receiveShadow = k !== 'pool' && k !== 'glow'; m.matrixAutoUpdate = false; m.renderOrder = k === 'pool' ? 5 : 0; g.add(m); }
    if (this.wires) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(this.wires, 3)); g.add(new THREE.LineSegments(G, M.wire)); }
    if (this.trees.length) g.add(this.w.trees(this.trees)); for (const e of this.extra) g.add(e);
    this.m = null; this.wires = null; return g;
  }
}
