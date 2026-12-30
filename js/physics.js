// Física do conjunto cavalo + carreta: modelo de bicicleta articulado, motor com curva de torque e freio a ar.
import { RING } from './network.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, G = 9.81;
export const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export class Rig {
  constructor(net, spec, model, mods = {}) {
    Object.assign(this, { net, spec, x: 0, z: 0, y: 0, h: 0, v: 0, steer: 0, gear: 1, rpm: 0, thr: 0, brk: 0, pitch: 0, roll: 0, air: 1, park: true, engine: true, retarder: 0, cruise: 0, shiftT: 0, lat: 0, trailer: null, cargoTon: 0, damage: 0, cargoDamage: 0, fuel: spec.tank, odo: 0, surf: 'asfalto', impact: 0, load: 0, auto: true, ty: 0, tpitch: 0, th: 0, powK: 1, brkK: 1, flat: 0, pull: 0, hitTrailer: false });
    this.L = Math.max(3, model.axleFront - model.axleRear); this.hitch = model.hitch.x; this.dims = model.dims;
    this.hp = spec.hp * (mods.motor ? 1.15 : 1); this.torque = spec.torque * (mods.motor ? 1.15 : 1); this.brakeK = mods.freio ? 1.2 : 1; this.gripK = mods.pneu ? 1.1 : 1; this.ecoK = mods.eco ? .88 : 1;
    const n = spec.gears, R = .5, top = spec.vmax / 3.6, last = 1650 * Math.PI / 30 * R / top, first = last * (n <= 6 ? 7.5 : 13);
    this.ratios = Array.from({ length: n }, (_, i) => first * Math.pow(last / first, n > 1 ? i / (n - 1) : 0)); this.R = R; this.rev = first;
  }
  place(x, z, h) { this.x = x; this.z = z; this.h = this.th = h; this.v = 0; this.steer = 0; this.park = true; this.gear = 1; const g = this.net.ground(x, z); this.y = this.ty = g.y; this.pitch = this.tpitch = 0; }
  attach(t, ton) { this.trailer = t; this.cargoTon = ton; this.cargoDamage = 0; this.th = this.h; }
  detach() { this.trailer = null; this.cargoTon = 0; }
  get mass() { return this.spec.mass + (this.trailer ? this.trailer.mass + this.cargoTon * 1000 : 0); }
  get hitchPos() { return { x: this.x + Math.cos(this.h) * this.hitch, z: this.z + Math.sin(this.h) * this.hitch }; }
  tq(rpm) { const r = clamp(rpm, 500, 2400), w = r * Math.PI / 30, shape = r < 1000 ? .62 + .38 * (r - 500) / 500 : r < 1500 ? 1 : 1 - (r - 1500) / 900 * .55; return Math.min(this.torque * shape, this.hp * 745 / w) * this.powK; }
  shift(d) { if (this.shiftT > 0) return false; const g = clamp(this.gear + d, -1, this.spec.gears); if (g === this.gear || (g < 0 && this.v > 1) || (g > 0 && this.v < -1)) return false; this.gear = g; this.shiftT = this.auto ? .38 : .28; return true; }
  // câmbio automático: só troca se a próxima marcha tiver giro e força para segurar o peso e a subida
  #autoShift(wr) {
    const g = this.gear, n = this.spec.gears, R = this.ratios, v = Math.abs(this.v), M = this.mass, rpm = i => v * R[i - 1] / this.R * 30 / Math.PI, force = i => rpm(i) > 2350 ? 0 : this.tq(Math.max(rpm(i), 950)) * R[i - 1] / this.R * .86;
    const need = 3.6 * v * v + M * G * ((this.surf === 'terra' ? .045 : .0065 + Math.min(4, this.flat) * .012) + Math.sin(this.pitch) * .75), up = 1350 + this.demand * 600, calm = this.sinceShift > 1.1;
    if (g < n && wr > up && this.sinceShift > .5 && (this.lastDir > 0 || this.sinceShift > 2.5)) { const lost = Math.max(0, need / M) * .4, after = rpm(g + 1) * Math.max(.3, 1 - lost / Math.max(v, .5)); if (after > 760 && force(g + 1) > need * 1.15 && (this.thr > .3 || wr > 2250 || this.demand < .35 || need < 0)) { if (this.shift(1)) { this.lastDir = 1; this.sinceShift = 0; } return; } }
    if (g > 1) { const step = R[g - 2] / R[g - 1], floor = Math.min(980, up / step * .8), weak = this.thr > .6 && force(g) < need * .97 && rpm(g - 1) < 2050 && calm; if ((wr < floor && (calm || wr < 620 || this.lastDir < 0)) || weak) { if (this.shift(-1)) { this.lastDir = -1; this.sinceShift = 0; } } }
  }
  // inp: {throttle, brake, steer -1..1, sens}
  update(dt, inp, grip, solids, hits) {
    grip *= this.gripK * (1 - Math.min(.35, this.flat * .09)); const v = this.v, av = Math.abs(v), kmh = av * 3.6;
    let thr = inp.throttle, brk = inp.brake;
    if (this.cruise && !thr && !brk) { const e = this.cruise / 3.6 - v; thr = clamp(e * 1.2 + .25, 0, 1); if (e < -1.4) brk = clamp((-e - 1.4) * .15, 0, .5); }
    if (inp.brake || this.park) this.cruise = 0;
    if (this.auto && !this.park) { // automático: S parado engata ré
      if (inp.brake && av < .4 && this.gear > 0) { this.revT = (this.revT || 0) + dt; if (this.revT > .35) { this.gear = -1; this.shiftT = .3; this.revT = 0; } }
      else if (this.gear < 0 && inp.throttle && av < .5) { this.gear = 1; this.shiftT = .3; } else if (!inp.brake) this.revT = 0;
      if (this.gear < 0) { thr = inp.brake; brk = v < -.3 || !inp.throttle ? inp.throttle : 0; if (v > .3) { brk = 1; thr = 0; } }
    }
    this.thr += clamp(thr - this.thr, -4 * dt, 2.4 * dt); this.brk += clamp(brk - this.brk, -5 * dt, 3 * dt);
    this.shiftT = Math.max(0, this.shiftT - dt); const ratio = this.gear > 0 ? this.ratios[this.gear - 1] : this.gear < 0 ? -this.rev : 0;
    const wr = Math.abs(v * ratio / this.R) * 30 / Math.PI, idle = 620; const run = this.engine && this.fuel > 0;
    let target = run ? Math.max(idle + this.thr * (ratio && wr > idle ? 0 : 650), wr) : 0; if (this.shiftT > 0) target = Math.max(idle, target * .8);
    this.rpm += (clamp(target, 0, 2500) - this.rpm) * Math.min(1, dt * 9);
    let F = 0; if (run && this.shiftT <= 0 && ratio) { if (wr < 2350) F = this.tq(Math.max(wr, 950)) * ratio / this.R * .86 * this.thr; if (!this.thr && wr > 700) F -= Math.sign(v) * this.torque * .09 * Math.abs(ratio) / this.R; if (this.retarder && av > 2) F -= Math.sign(v) * Math.min(this.retarder * .16 * this.torque * Math.abs(ratio) / this.R, this.mass * .45 * this.retarder); }
    this.sinceShift = (this.sinceShift ?? 9) + dt; this.demand = Math.max(this.thr, (this.demand || 0) - dt * .12); if (this.auto && run && this.gear > 0 && this.shiftT <= 0) this.#autoShift(wr);
    const M = this.mass, drive = (this.spec.mass * .65 + (this.trailer ? this.cargoTon * 260 + 1500 : 0)) * G * .75 * grip * (this.surf === 'terra' ? .8 : 1); F = clamp(F, -drive, drive); this.slip = Math.abs(F) >= drive * .99;
    // resistências
    F -= 3.6 * v * av; const roll = M * G * (this.surf === 'terra' ? .045 : .0065 + Math.min(4, this.flat) * .012);
    F -= M * G * Math.sin(this.pitch) * .75;
    let B = this.brk * M * 5.4 * Math.min(1, grip + .1) * this.brakeK * this.brkK * (.35 + .65 * Math.min(1, this.air * 1.6)) + (this.park ? M * 4 : 0) + roll + (this.auto && this.gear > 0 && !inp.throttle && v < .25 ? M * 3 : 0); // segura na subida
    this.air = clamp(this.air + dt * (run ? .035 : 0) - this.brk * dt * .02, .15, 1);
    let nv = v + F / M * dt; const db = B / M * dt; if (Math.abs(nv) <= db) nv = 0; else nv -= Math.sign(nv) * db; const top = this.spec.vmax / 3.6 * 1.05; if (nv > top && F > 0) nv = Math.max(v - dt, top); this.acc = (nv - v) / dt; this.v = nv; this.load = clamp(this.thr, 0, 1);
    // direção
    const maxS = .62 / (1 + Math.pow(kmh / 42, 1.6)), safe = av > 3 ? Math.atan(3.3 * Math.min(1, grip) * this.L / (v * v)) : 9, ts = clamp(inp.steer + (av > 1 ? this.pull : 0), -1, 1) * Math.min(maxS, safe), rate = (.45 + inp.sens * .8) * (inp.steer ? 1 : 1.5) / (1 + kmh / 90); this.steer += clamp(ts - this.steer, -rate * dt, rate * dt);
    let w = this.v / this.L * Math.tan(this.steer); const lim = 5 * grip * (this.surf === 'terra' ? .65 : 1); if (Math.abs(w * this.v) > lim) w = Math.sign(w) * lim / Math.abs(this.v); this.lat = w * this.v;
    const px = this.x, pz = this.z;
    if (this.trailer) { const vx = Math.cos(this.h) * this.v - Math.sin(this.h) * this.hitch * w, vz = Math.sin(this.h) * this.v + Math.cos(this.h) * this.hitch * w; this.th += (-vx * Math.sin(this.th) + vz * Math.cos(this.th)) / this.trailer.axle * dt; }
    this.h += w * dt; this.x += Math.cos(this.h) * this.v * dt; this.z += Math.sin(this.h) * this.v * dt;
    if (this.trailer) { const a = wrap(this.h - this.th), mx = 1.35; if (Math.abs(a) > mx) { this.th = this.h - Math.sign(a) * mx; if (this.v < 0) { this.v *= .3; this.jack = true; } } else this.jack = false; }
    this.th = this.trailer ? this.th : this.h;
    // curva só estraga a carga se for abuso: acima do limite por mais de 1 s (e o jogo avisa antes)
    this.over = Math.abs(this.lat) > 3.7 ? (this.over || 0) + dt : Math.max(0, (this.over || 0) - dt * 2); if (this.trailer && this.over > 1) this.cargoDamage = Math.min(1, this.cargoDamage + (Math.abs(this.lat) - 3.7) * dt * .008);
    this.impact = 0; this.#collide(solids, hits);
    // altura e inclinação
    const c = Math.cos(this.h), s = Math.sin(this.h), g0 = this.net.ground(this.x, this.z), g1 = this.net.ground(this.x + c * this.L, this.z + s * this.L); this.surf = g0.surf; this.near = g0.n;
    const k = Math.min(1, dt * 12); this.y += (g0.y - this.y) * (Math.abs(g0.y - this.y) > 3 ? 1 : k); this.pitch += (Math.atan2(g1.y - g0.y, this.L) - this.pitch) * Math.min(1, dt * 7);
    const bump = this.surf === 'terra' ? Math.sin(this.odo * 1.7) * .012 * Math.min(1, av / 6) : 0; this.roll += (clamp(this.lat * .013, -.07, .07) + bump - this.roll) * Math.min(1, dt * 4);
    if (this.trailer) { const hp = this.hitchPos, ax = hp.x - Math.cos(this.th) * this.trailer.axle, az = hp.z - Math.sin(this.th) * this.trailer.axle, ga = this.net.ground(ax, az), hy = this.y + Math.sin(this.pitch) * this.hitch; this.ty = hy; this.tpitch += (Math.atan2(hy - ga.y, this.trailer.axle) - this.tpitch) * Math.min(1, dt * 7); }
    const d = Math.hypot(this.x - px, this.z - pz); this.odo += d; return d;
  }
  circles() { const o = [], c = Math.cos(this.h), s = Math.sin(this.h), a = -this.dims.rear + 1.1, b = this.dims.front - 1.15; for (let i = 0; i < 3; i++) { const u = a + (b - a) * i / 2; o.push({ x: this.x + c * u, z: this.z + s * u, r: 1.22, u }); } if (this.trailer) { const hp = this.hitchPos, tc = Math.cos(this.th), ts = Math.sin(this.th), A = this.trailer.dims.front - 1.2, B = -this.trailer.dims.rear + 1.2; for (let i = 0; i < 6; i++) { const u = A + (B - A) * i / 5; o.push({ x: hp.x + tc * u, z: hp.z + ts * u, r: 1.24, u, t: true }); } } return o; }
  #push(c, nx, nz, d, k = 1) { this.x += nx * d; this.z += nz * d; const vx = Math.cos(this.h) * this.v, vz = Math.sin(this.h) * this.v, vn = vx * nx + vz * nz; if (c.t) this.th += (-nx * Math.sin(this.th) + nz * Math.cos(this.th)) * d * .06 * Math.sign(c.u || -1); else this.h += (-nx * Math.sin(this.h) + nz * Math.cos(this.h)) * d * .12; if (vn < 0) { const hit = -vn * k; if (hit > this.impact) { this.impact = hit; this.hitTrailer = !!c.t; } const along = 1 - Math.min(1, Math.abs(vn) / (Math.abs(this.v) + .01)); this.v *= .25 + .74 * along; if (hit > 1) { this.damage = Math.min(1, this.damage + hit * hit * .0011); if (this.trailer) this.cargoDamage = Math.min(1, this.cargoDamage + hit * hit * .0009); } } }
  #collide(solids, hits) {
    const cs = this.circles().sort((a, b) => (a.t ? 1 : 0) - (b.t ? 1 : 0) || b.u - a.u); let side = 0; // a mureta empurra tudo para o lado da frente do cavalo, senão o conjunto fica preso
    for (const c of cs) {
      for (const o of solids) { const dx = c.x - o.x, dz = c.z - o.z, C = Math.cos(o.rot || 0), S = Math.sin(o.rot || 0), u = dx * C + dz * S, v = -dx * S + dz * C, qu = clamp(u, -o.hx, o.hx), qv = clamp(v, -o.hz, o.hz); let eu = u - qu, ev = v - qv, d = Math.hypot(eu, ev); if (d >= c.r) continue; let pen; if (d < 1e-4) { const pu = o.hx - Math.abs(u), pv = o.hz - Math.abs(v); if (pu < pv) { eu = Math.sign(u) || 1; ev = 0; pen = pu + c.r; } else { ev = Math.sign(v) || 1; eu = 0; pen = pv + c.r; } } else { pen = c.r - d; eu /= d; ev /= d; } this.#push(c, eu * C - ev * S, eu * S + ev * C, Math.min(pen, .6), o.soft ? .5 : 1); if (hits) hits.push(o); }
      const n = this.near; if (n && n.e.type === 'dual' && Math.abs(n.off) < 9) { const q = this.net.nearest(c.x, c.z, e => e === n.e); if (q && Math.abs(q.off) < .3 + c.r && medianAt(this.net, q.e, q.s)) { const e = q.e, sg = side || (side = Math.sign(q.off) || 1); if ((Math.sign(q.off) || 1) !== sg) continue; this.#push(c, -e.tz[q.i] * sg, e.tx[q.i] * sg, .3 + c.r - Math.abs(q.off), .6); } }
    }
  }
}
export function medianAt(net, e, s) { if (s < RING + 45 || s > e.len - RING - 45) return false; for (const f of net.facilities) if (f.e === e && (f.type === 'pedagio' || f.type === 'aduana') && Math.abs(f.s - s) < 40) return false; return true; }
