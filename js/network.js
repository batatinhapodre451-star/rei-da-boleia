// Malha viária, relevo e rotas. Sem dependência de Three.js. x = leste, z = sul, y = cima, metros.
import { CITIES, ROADS } from './data.js';
const S = 1900, STEP = 10, CELL = 120;
export const RING = 230, HUB = 36, CITY_R = 420;
export const PROFILE = {
  dual: { half: 10.5, lanes: [3.2, 6.9], limit: 100 }, simple: { half: 5.6, lanes: [1.9], limit: 80 },
  avenue: { half: 8, lanes: [2, 5.4], limit: 50 },
};
export const project = (lat, lon) => ({ x: (lon + 50) * S * .92, z: -(lat + 22) * S });
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export function hash2(x, z) { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function noise(x, z) { const X = Math.floor(x), Z = Math.floor(z), a = x - X, b = z - Z, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(hash2(X, Z), hash2(X + 1, Z), u), lerp(hash2(X, Z + 1), hash2(X + 1, Z + 1), u), v) * 2 - 1; }
const COAST = [[-5, -34.4], [-8, -34.5], [-13, -38.1], [-17, -38.6], [-20.3, -39.7], [-22.6, -41.6], [-23.2, -43.2], [-24, -44.8], [-25, -45.7], [-26, -48.1], [-28, -48.2], [-30, -49.8], [-33, -52.8], [-34.6, -57.6], [-37, -57]].map(([a, o]) => project(a, o));

export class Network {
  constructor() {
    this.cities = CITIES.map(c => ({ ...c, ...project(c.lat, c.lon), r: CITY_R, radials: [], ring: null }));
    this.city = Object.fromEntries(this.cities.map(c => [c.id, c]));
    this.edges = []; this.grid = new Map(); this.pads = []; this.facilities = [];
    ROADS.forEach((r, i) => this.#road(r, i));
    this.cities.forEach(c => this.#ring(c));
    this.edges.forEach(e => { for (let i = 0; i < e.n; i++) this.#put(e.x[i], e.z[i], { e, i }); });
    this.#facilities();
  }
  #put(x, z, o) { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(o); }
  // distância até o mar: negativa = dentro d'água
  coast(x, z) { let i = 0; while (i < COAST.length - 2 && COAST[i + 1].z < z) i++; const a = COAST[i], b = COAST[i + 1], t = clamp((z - a.z) / (b.z - a.z), 0, 1), dx = b.x - a.x, dz = b.z - a.z; return (lerp(a.x, b.x, t) - x) * Math.abs(dz) / Math.hypot(dx, dz) + noise(x / 500, z / 500) * 120; }
  biome(x, z) { let b, d = 1e18; for (const c of this.cities) { const q = (c.x - x) ** 2 + (c.z - z) ** 2; if (q < d) { d = q; b = c; } } const k = this.coast(x, z); if (k < 900 && b.biome !== 'pampa' && b.biome !== 'andes') return 'litoral'; return b.biome; }
  // relevo natural, sem estradas
  base(x, z) {
    let w = 0, h = 0, andes = 0;
    for (const c of this.cities) { const d2 = (c.x - x) ** 2 + (c.z - z) ** 2, q = 1 / (d2 * d2 / 1e12 + 1e-6); w += q; h += q * c.elev; if (c.biome === 'andes') andes += q; }
    h /= w; andes /= w;
    const n = noise(x / 1400, z / 1400), m = noise(x / 420 + 9, z / 420), f = noise(x / 110, z / 110 + 5);
    h += n * 26 + m * 16 + f * 3.5;
    const am = smooth(.45, .95, andes) * smooth(2600, 1200, Math.abs(x - project(0, -69.9).x));
    if (am > 0) h += am * (150 + 190 * (1 - Math.abs(noise(x / 700, z / 700))) * (1 - Math.abs(m)) + f * 14);
    if (h < 6) h = 2.5 + 3.5 / (1 + (6 - h) * .25); // sem buraco abaixo do nível do mar no interior
    const k = this.coast(x, z); if (k < 700) h = lerp(k < 0 ? -9 : 2.5, Math.max(h, 3), smooth(-60, 700, k));
    return h;
  }
  #road(r, idx) {
    const A = this.city[r.a], B = this.city[r.b], rnd = rng(idx * 77 + 5);
    const ctl = [{ x: A.x, z: A.z }, ...(r.via || []).map(v => ({ ...project(v[0], v[1]), y: v[2] })), { x: B.x, z: B.z }];
    // pontos intermediários com curvas suaves; saída reta das cidades
    const P = []; for (let j = 0; j < ctl.length - 1; j++) {
      const a = ctl[j], b = ctl[j + 1], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, n = Math.max(2, Math.round(L / 480));
      for (let i = 0; i < n; i++) { const s = L * i / n, edge = Math.min((j ? 1e9 : s), (j < ctl.length - 2 ? 1e9 : L - s)), w = i ? smooth(480, 1200, edge) * (rnd() * 2 - 1) * 120 : 0; P.push({ x: a.x + ux * s - uz * w, z: a.z + uz * s + ux * w }); }
    } P.push(ctl[ctl.length - 1]);
    const raw = []; const g = i => P[clamp(i, 0, P.length - 1)];
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 40; k++) { const t = k / 40, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), q = o => .5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * t * t + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * t * t * t); raw.push([q('x'), q('z')]); }
    raw.push([B.x, B.z]);
    const e = this.#edge(raw, { a: r.a, b: r.b, name: r.name, type: r.type, border: r.border });
    // perfil de altura: natural suavizado, plano nas cidades, rampa limitada
    const n = e.n, y = new Float64Array(n); for (let i = 0; i < n; i++) { const s = i * STEP; y[i] = s < CITY_R ? A.elev : (n - 1 - i) * STEP < CITY_R ? B.elev : Math.max(3.5, this.base(e.x[i], e.z[i])); }
    for (const v of ctl) if (v.y) { let bi = 0, bd = 1e18; for (let i = 0; i < n; i++) { const d = (e.x[i] - v.x) ** 2 + (e.z[i] - v.z) ** 2; if (d < bd) { bd = d; bi = i; } } for (let i = Math.max(45, bi - 60); i < Math.min(n - 45, bi + 60); i++) y[i] = v.y; }
    const fix = i => i * STEP < CITY_R || (n - 1 - i) * STEP < CITY_R;
    let q = y; for (let p = 0; p < 60; p++) { const o = q.slice(); for (let i = 3; i < n - 3; i++) if (!fix(i)) o[i] = (q[i - 3] + q[i - 1] + q[i] + q[i + 1] + q[i + 3]) / 5; q = o; }
    const G = .065 * STEP; for (let i = 1; i < n; i++) if (!fix(i)) q[i] = clamp(q[i], q[i - 1] - G, q[i - 1] + G); for (let i = n - 2; i > 0; i--) if (!fix(i)) q[i] = clamp(q[i], q[i + 1] - G, q[i + 1] + G);
    for (let p = 0; p < 8; p++) { const o = q.slice(); for (let i = 1; i < n - 1; i++) if (!fix(i)) o[i] = (q[i - 1] + q[i] * 2 + q[i + 1]) / 4; q = o; }
    e.y.set(q); A.radials.push({ e, end: 0 }); B.radials.push({ e, end: 1 });
  }
  #edge(raw, props) {
    const x = [], z = []; let acc = 0; x.push(raw[0][0]); z.push(raw[0][1]);
    for (let i = 1; i < raw.length; i++) { let [ax, az] = raw[i - 1]; const [bx, bz] = raw[i]; let L = Math.hypot(bx - ax, bz - az); while (acc + L >= STEP) { const t = (STEP - acc) / L; ax += (bx - ax) * t; az += (bz - az) * t; x.push(ax); z.push(az); L = Math.hypot(bx - ax, bz - az); acc = 0; if (L < 1e-9) break; } acc += L; }
    const n = x.length, e = { id: this.edges.length, n, step: STEP, len: (n - 1) * STEP, x: Float64Array.from(x), z: Float64Array.from(z), y: new Float64Array(n), tx: new Float64Array(n), tz: new Float64Array(n), ...props, ...PROFILE[props.type] };
    for (let i = 0; i < n; i++) { const a = props.loop ? (i - 1 + n - 1) % (n - 1) : Math.max(0, i - 1), b = props.loop ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1), dx = x[b] - x[a], dz = z[b] - z[a], L = Math.hypot(dx, dz) || 1; e.tx[i] = dx / L; e.tz[i] = dz / L; }
    this.edges.push(e); return e;
  }
  #ring(c) { const raw = [], n = Math.round(2 * Math.PI * RING / STEP); const R = n * STEP / (2 * Math.PI); c.ringR = R; for (let i = 0; i <= n * 8; i++) { const a = i / (n * 8) * Math.PI * 2; raw.push([c.x + Math.cos(a) * R, c.z + Math.sin(a) * R]); } const e = this.#edge(raw, { type: 'avenue', name: 'Av. Perimetral', city: c.id, loop: true }); e.y.fill(c.elev); c.ring = e; }
  // ponto na estrada: s em metros ao longo, off = deslocamento lateral (positivo = direita de quem vai de a para b)
  at(e, s, off = 0) { s = e.loop ? ((s % e.len) + e.len) % e.len : clamp(s, 0, e.len); const f = s / STEP, i = Math.min(e.n - 2, Math.floor(f)), t = f - i, tx = lerp(e.tx[i], e.tx[i + 1], t), tz = lerp(e.tz[i], e.tz[i + 1], t), L = Math.hypot(tx, tz) || 1; return { x: lerp(e.x[i], e.x[i + 1], t) - tz / L * off, z: lerp(e.z[i], e.z[i + 1], t) + tx / L * off, y: lerp(e.y[i], e.y[i + 1], t), tx: tx / L, tz: tz / L }; }
  // estrada mais próxima: {e,i,s,off,dist,y} ou null (alcance ~120 m)
  nearest(x, z, filter) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); let bd = 1e18, b = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = this.grid.get((cx + i) + ',' + (cz + j)); if (a) for (const o of a) { if (filter && !filter(o.e)) continue; const d = (o.e.x[o.i] - x) ** 2 + (o.e.z[o.i] - z) ** 2; if (d < bd) { bd = d; b = o; } } }
    if (!b) return null; const { e, i } = b, dx = x - e.x[i], dz = z - e.z[i], al = dx * e.tx[i] + dz * e.tz[i], off = -dx * e.tz[i] + dz * e.tx[i], s = clamp(i * STEP + al, 0, e.len), f = s / STEP, k = Math.min(e.n - 2, Math.floor(f));
    const over = Math.abs(i * STEP + al - s); return { e, i, s, off, dist: Math.hypot(off, over), y: lerp(e.y[k], e.y[k + 1], f - k) };
  }
  padAt(x, z, m = 0) { for (const p of this.pads) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > 12000) continue; const u = dx * p.tx + dz * p.tz, v = -dx * p.tz + dz * p.tx; if (Math.abs(u) <= p.hl + m && Math.abs(v) <= p.hw + m) return p; } return null; }
  cityAt(x, z, r = CITY_R) { for (const c of this.cities) if ((c.x - x) ** 2 + (c.z - z) ** 2 < r * r) return c; return null; }
  // altura do TERRENO (malha), fica um pouco abaixo do asfalto
  heightAt(x, z) {
    let h = this.base(x, z);
    for (const c of this.cities) { const d = Math.hypot(c.x - x, c.z - z); if (d < 760) h = lerp(c.elev - .12, h, smooth(CITY_R, 760, d)); }
    const n = this.nearest(x, z); if (n) h = lerp(n.y - .15, h, smooth(n.e.half + 5, n.e.half + 75, n.dist));
    for (const p of this.pads) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > 25000) continue; const u = Math.max(0, Math.abs(dx * p.tx + dz * p.tz) - p.hl), v = Math.max(0, Math.abs(-dx * p.tz + dz * p.tx) - p.hw), d = Math.hypot(u, v); if (d < 50) h = lerp(p.y - .15, h, smooth(4, 50, d)); }
    return h;
  }
  // altura e piso onde a roda encosta
  ground(x, z) {
    const n = this.nearest(x, z); if (n && n.dist <= n.e.half) return { y: n.y, surf: 'asfalto', n };
    const p = this.padAt(x, z); if (p) return { y: p.y, surf: 'asfalto', n, pad: p };
    const c = this.cityAt(x, z, HUB); if (c) return { y: c.elev, surf: 'asfalto', n };
    return { y: this.heightAt(x, z) + .02, surf: 'terra', n };
  }
  #pad(type, e, s, side, hl, hw, extra = {}) { const off = side * (e.half + hw - .5), p = this.at(e, s, off); const pad = { id: this.pads.length, type, e, s, side, hl, hw, x: p.x, z: p.z, y: this.at(e, s).y, tx: p.tx, tz: p.tz, ...extra }; this.pads.push(pad); this.facilities.push(pad); return pad; }
  #facilities() {
    const names = ['Posto Boiadeiro', 'Posto Três Marias', 'Rede Estradão', 'Posto Ipê Amarelo', 'Posto Gaúcho', 'Posto Sertanejo', 'Posto da Serra']; let k = 0;
    for (const e of this.edges) {
      if (e.loop) continue; const L = e.len, free = f => Math.max(CITY_R + 150, Math.min(L - CITY_R - 150, L * f));
      const flat = (s, hl) => { let best = s, bv = 1e9; for (let d = -300; d <= 300; d += 20) { const q = clamp(s + d, CITY_R + 120, L - CITY_R - 120), a = this.at(e, q - hl), b = this.at(e, q + hl), v = Math.abs(a.y - b.y) + 40 * Math.abs(a.tx * b.tz - a.tz * b.tx); if (v < bv) { bv = v; best = q; } } const i0 = Math.max(1, Math.floor((best - hl) / STEP) - 1), i1 = Math.min(e.n - 2, Math.ceil((best + hl) / STEP) + 1), y = this.at(e, best).y; for (let i = i0; i <= i1; i++) e.y[i] = y; for (let p = 0; p < 40; p++) for (let i = Math.max(44, i0 - 25); i < Math.min(e.n - 44, i1 + 25); i++) if (i < i0 || i > i1) e.y[i] = (e.y[i - 1] + e.y[i] + e.y[i + 1]) / 3; return best; };
      const list = []; if (L > 2600) { list.push(['posto', .3, 1]); if (L > 5200) list.push(['posto', .72, -1]); }
      if (L > 3600) { list.push(['balanca', .44, 1], ['balanca', .56, -1]); }
      for (const [t, f, side] of list) { const hl = t === 'posto' ? 58 : 46, s = flat(free(f), hl); this.#pad(t, e, s, side, hl, t === 'posto' ? 25 : 9, { name: t === 'posto' ? names[k++ % names.length] : 'Balança ' + e.name }); }
      const gates = []; if (e.type === 'dual' && L > 1500 && !e.border) gates.push(['pedagio', L > 5000 ? .16 : .5]); if (e.type === 'dual' && L > 5000 && !e.border) gates.push(['pedagio', .86]); if (e.border) gates.push(['aduana', e.border]);
      for (const [t, f] of gates) { const s = flat(free(f), 30), p = this.at(e, s); this.facilities.push({ id: 'g' + this.facilities.length, type: t, e, s, x: p.x, z: p.z, y: p.y, tx: p.tx, tz: p.tz, hl: 14, hw: e.half + 6, name: (t === 'aduana' ? 'Aduana ' : 'Pedágio ') + e.name, price: t === 'aduana' ? 180 : 38 + (e.id * 7) % 30 }); }
    }
    // pátios urbanos do lado de fora da perimetral, nos maiores vãos entre rodovias
    for (const c of this.cities) {
      const R = c.ringR, ang = c.radials.map(r => { const p = this.at(r.e, r.end ? r.e.len - R : R); return Math.atan2(p.z - c.z, p.x - c.x); }).sort((a, b) => a - b);
      c.crossings = ang; const gaps = ang.map((a, i) => { const b = i + 1 < ang.length ? ang[i + 1] : ang[0] + Math.PI * 2; return { a, w: b - a }; });
      const used = []; const take = () => { gaps.sort((p, q) => q.w - p.w); const g = gaps.shift(), m = g.a + g.w / 2; gaps.push({ a: g.a, w: g.w / 2 }, { a: m, w: g.w / 2 }); used.push(m); return m; };
      const put = (t, hl, hw, name) => { const m = take(); return this.#pad(t, c.ring, ((m + Math.PI * 4) % (Math.PI * 2)) * R, -1, hl, hw, { city: c.id, name }); };
      c.depot = put('deposito', 48, 36, 'Terminal de Cargas ' + c.name); c.garage = put('garagem', 34, 26, 'Garagem ' + c.name); c.shop = put('posto', 40, 24, 'Posto ' + c.name);
    }
  }
  // semáforos nos cruzamentos perimetral x rodovia: 'g' | 'y' | 'r'
  signal(axis, t) { const p = ((axis === 'ring' ? t + 16 : t) % 32); return p < 11 ? 'g' : p < 13.5 ? 'y' : 'r'; /* 2,5 s de vermelho geral para o cruzamento esvaziar */ }
  // vaga de carregamento/entrega no pátio: 4 docas. frente do caminhão aponta para a rua
  dock(pad, i = 0) { const u = -27 + (i % 4) * 18, v = 6, nx = -pad.tz, nz = pad.tx; const s = pad.side; return { x: pad.x + pad.tx * u + nx * v * s, z: pad.z + pad.tz * u + nz * v * s, y: pad.y, heading: Math.atan2(nz * -s, nx * -s) }; }
  // Dijkstra entre cidades -> {legs:[{e,dir}], dist}
  route(from, to) { const D = { [from]: 0 }, prev = {}, Q = new Set(this.cities.map(c => c.id)); while (Q.size) { let u, m = 1e18; for (const q of Q) if ((D[q] ?? 1e18) < m) { m = D[q]; u = q; } if (!u || u === to) break; Q.delete(u); for (const r of this.city[u].radials) { const v = r.end ? r.e.a : r.e.b, d = m + r.e.len; if (d < (D[v] ?? 1e18)) { D[v] = d; prev[v] = { u, e: r.e, dir: r.end ? -1 : 1 }; } } } const legs = []; let c = to; while (c !== from && prev[c]) { legs.unshift({ e: prev[c].e, dir: prev[c].dir }); c = prev[c].u; } return { legs, dist: D[to] ?? 0 }; }
  // 1 m de jogo = KM metros "de verdade" no odômetro/frete
  static KM = 60;
}
