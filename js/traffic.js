// Trânsito: veículos por faixa com distância de segurança, semáforo, pedágio e rotatória.
import { HUB } from './network.js';
import { wrap } from './physics.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const COL = ['#f2f2ef', '#c9ccd0', '#23272c', '#8d949b', '#a8231d', '#1d3f73', '#e6e0cf', '#3c5a3f'];
const TOP = [1.02, 1.05, 1, 1.08, .95, .9, .82, 1.1], W = [0, 0, 0, 1, 1, 2, 3, 3, 4, 5, 6, 6, 6, 7, 7];
export class Traffic {
  constructor(scene, net, buildCar) { Object.assign(this, { scene, net, buildCar, cars: [], pool: {}, density: .6, t: 0 }); }
  clear() { for (const c of this.cars) this.#free(c); this.cars = []; }
  #free(c) { c.m.group.visible = false; (this.pool[c.kind] ||= []).push(c.m); }
  #spawn(px, pz, init) {
    const a = Math.random() * 6.283, d = init ? 60 + Math.random() * 380 : 260 + Math.random() * 180, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d, n = this.net.nearest(x, z); if (!n || n.dist > 70) return; const { e, s } = n; if (!e.loop && (s < HUB + 25 || s > e.len - HUB - 25)) return;
    const kind = W[Math.random() * W.length | 0], dir = Math.random() < .5 ? 1 : -1, lane = e.lanes.length > 1 && kind < 5 && Math.random() < .5 ? 0 : e.lanes.length - 1, p = this.net.at(e, s, dir * e.lanes[lane]);
    if (Math.hypot(p.x - px, p.z - pz) < (init ? 45 : 200)) return; for (const c of this.cars) if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 500) return;
    const m = (this.pool[kind] || []).pop() || this.buildCar(kind, COL[Math.random() * COL.length | 0]); if (!m.group.parent) this.scene.add(m.group); m.group.visible = true;
    this.cars.push({ kind, m, e, dir, lane, s, v: e.limit / 3.6 * .7, k: TOP[kind] * (.9 + Math.random() * .16), x: p.x, z: p.z, y: p.y, h: Math.atan2(p.tz * dir, p.tx * dir), len: m.dims.length, path: null, stop: 0, off: dir * e.lanes[lane] });
  }
  prime(px, pz) { this.clear(); for (let i = 0; i < 300 && this.cars.length < 34 * this.density; i++) this.#spawn(px, pz, true); }
  // obstacles: [{x,z,r,v}] (jogador e parceiros)
  update(dt, px, pz, time, obstacles, lights, wet) {
    const max = Math.round(34 * this.density); for (let i = 0; i < 3 && this.cars.length < max; i++) this.#spawn(px, pz, false);
    const lanes = new Map(); for (const c of this.cars) if (!c.path) { const k = c.e.id + '|' + c.dir + '|' + c.lane; let a = lanes.get(k); if (!a) lanes.set(k, a = []); a.push(c); }
    for (const a of lanes.values()) a.sort((p, q) => (p.s - q.s) * p.dir);
    const near = obstacles.filter(o => (o.x - px) ** 2 + (o.z - pz) ** 2 < 4e5);
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i], e = c.e; if ((c.x - px) ** 2 + (c.z - pz) ** 2 > 480 * 480) { this.#free(c); this.cars.splice(i, 1); continue; }
      // nó no trânsito: parado muito tempo fora do sinal vermelho, o veículo sai de cena para liberar a via
      c.jam = c.v < .3 && !c.red ? (c.jam || 0) + dt : 0; if (c.jam > 9) { this.#free(c); this.cars.splice(i, 1); continue; } c.red = false;
      let gap = 1e9, vl = 0; const want0 = e.limit / 3.6 * c.k * (1 - wet * .15); let want = want0;
      const fx = Math.cos(c.h), fz = Math.sin(c.h);
      for (const o of near) { const dx = o.x - c.x, dz = o.z - c.z, al = dx * fx + dz * fz; if (al < 0 || al > 90) continue; let lat = Math.abs(-dx * fz + dz * fx); if (!c.path && al > 12) { const q = this.net.nearest(o.x, o.z, k => k === e); if (q) lat = Math.abs(q.off - c.off); } if (lat < o.r + 1.1) { const g = al - o.r - c.len / 2 - 1; if (g < gap) { gap = g; vl = Math.max(0, o.v * Math.cos(wrap(o.h - c.h))); } } }
      if (!c.path) {
        const a = lanes.get(e.id + '|' + c.dir + '|' + c.lane), j = a.indexOf(c), l = a[j + 1]; if (l) { const g = Math.abs(l.s - c.s) - (l.len + c.len) / 2; if (g < gap) { gap = g; vl = l.v; c.red = !!l.red2 && g < 12; } }
        // curva fechada
        const ii = clamp(Math.round(c.s / 10) + c.dir * 4, 1, e.n - 2), cur = Math.abs(e.tx[ii + 1] * e.tz[ii - 1] - e.tz[ii + 1] * e.tx[ii - 1]) / 20; if (cur > .002) want = Math.min(want, Math.sqrt(2.6 / cur));
        if (!e.loop) {
          const toEnd = c.dir > 0 ? e.len - c.s : c.s, city = this.net.city[c.dir > 0 ? e.b : e.a], R = city.ringR, from = c.dir > 0 ? c.s : e.len - c.s, d1 = toEnd - R - 11, c0 = this.net.city[c.dir > 0 ? e.a : e.b], d2 = c0.ringR - 11 - from;
          if (toEnd < 420 || from < 420) want = Math.min(want, 60 / 3.6 * c.k); if (toEnd < 90) want = Math.min(want, 9);
          const sg = this.net.signal('radial', time); if (sg !== 'g') for (const d of [d1, d2]) if (d > -1 && d < 70) { const g = d - c.len / 2; if (g > -2 && (sg === 'r' || g > c.v * 1.4) && g < gap) { gap = Math.max(.1, g); vl = 0; c.red = true; } }
          for (const f of this.net.facilities) if (f.e === e && (f.type === 'pedagio' || f.type === 'aduana')) { const d = (f.s - c.s) * c.dir; if (d > -12 && d < 70) want = Math.min(want, 5 + Math.max(0, d) * .16); }
          if (toEnd < HUB - 4) this.#hub(c, city);
        } else {
          const city = this.net.city[e.city], sg = this.net.signal('ring', time); if (sg !== 'g') for (const an of city.crossings) { let d = ((an + 6.2832) % 6.2832) * city.ringR - c.s; d *= c.dir; d = ((d % e.len) + e.len) % e.len; const g = d - 13 - c.len / 2; if (g > -1 && g < 60 && (sg === 'r' || g > c.v * 1.4) && g < gap) { gap = Math.max(.1, g); vl = 0; c.red = true; } }
        }
      } else want = Math.min(want, 7.5);
      if (c.stop > 0) { c.stop -= dt; want = 0; }
      c.red2 = c.red; const s0 = 3, T = 1.5, des = s0 + Math.max(0, c.v * T + c.v * (c.v - vl) / 5); let acc = want > .1 ? 1.7 * (1 - Math.pow(c.v / want, 4)) : -6; if (gap < 1e8) acc -= 1.7 * (des / Math.max(gap, .5)) ** 2; acc = clamp(acc, -8, 1.8); c.v = Math.max(0, c.v + acc * dt); c.brake = acc < -.8;
      let ty;
      if (c.path) { c.ps += c.v * dt; const P = c.path; while (c.pi < P.length - 2 && c.ps > P[c.pi + 1].s) c.pi++; const a = P[c.pi], b = P[c.pi + 1], t = clamp((c.ps - a.s) / (b.s - a.s || 1), 0, 1); const nx = a.x + (b.x - a.x) * t, nz = a.z + (b.z - a.z) * t, th = Math.atan2(b.z - a.z, b.x - a.x); c.h += wrap(th - c.h) * Math.min(1, dt * 5); c.x = nx; c.z = nz; ty = a.y; if (c.ps >= P[P.length - 1].s) { const n = c.next; c.e = n.e; c.dir = n.end ? -1 : 1; c.s = n.end ? n.e.len - HUB : HUB; c.lane = Math.min(c.lane, n.e.lanes.length - 1); c.off = c.dir * n.e.lanes[c.lane]; c.path = null; } }
      else { c.s += c.v * c.dir * dt; if (e.loop) c.s = (c.s + e.len) % e.len; const p = this.net.at(c.e, c.s, c.off + (c.shove || 0)); if (c.shove) c.shove *= Math.exp(-dt * .5); c.x = p.x; c.z = p.z; ty = p.y; c.h = Math.atan2(p.tz * c.dir, p.tx * c.dir); }
      c.y = ty; const g = c.m.group; g.position.set(c.x, c.y + .02, c.z); g.rotation.y = -c.h; if (c.dir2 !== c.brake || c.l !== lights) { c.m.setLights({ low: lights, brake: c.brake }); c.dir2 = c.brake; c.l = lights; }
    }
  }
  // rotatória, sentido anti-horário (mão brasileira)
  #hub(c, city) {
    const opts = city.radials.filter(r => r.e !== c.e), n = opts.length ? opts[Math.random() * opts.length | 0] : city.radials[0], dir = n.end ? -1 : 1, lane = Math.min(c.lane, n.e.lanes.length - 1), out = this.net.at(n.e, n.end ? n.e.len - HUB : HUB, dir * n.e.lanes[lane]);
    let a0 = Math.atan2(c.z - city.z, c.x - city.x), a1 = Math.atan2(out.z - city.z, out.x - city.x); while (a1 > a0 - .35) a1 -= Math.PI * 2; const r = c.lane ? 26 : 20, P = [{ x: c.x, z: c.z }]; const N = Math.max(3, Math.ceil((a0 - a1) / .2)); for (let i = 1; i < N; i++) { const a = a0 + (a1 - a0) * i / N; P.push({ x: city.x + Math.cos(a) * r, z: city.z + Math.sin(a) * r }); } P.push(out); let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); p.s = s; p.y = city.elev; }); c.path = P; c.pi = 0; c.ps = 0; c.next = n;
  }
  // colisores para o jogador
  solids(x, z, r) { const o = []; for (const c of this.cars) if ((c.x - x) ** 2 + (c.z - z) ** 2 < r * r) o.push({ x: c.x, z: c.z, hx: c.len / 2, hz: c.m.dims.width / 2, rot: c.h, car: c, soft: true }); return o; }
}
