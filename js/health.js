// Estado do conjunto: peças do cavalo, baú e cada pneu. Regras de desgaste, pane e preço dos serviços.
import { spec } from './state.js';
const c01 = v => Math.max(0, Math.min(1, v));
export const PARTS = { motor: 'Motor', cambio: 'Câmbio', freio: 'Freios', lataria: 'Cabine e lataria' };
export class Health {
  constructor(truck, nTruck, nTrailer, trip) {
    const d = truck.damage || 0, h = truck.hp; this.p = h?.p ? { ...h.p } : { motor: d, cambio: d, freio: d, lataria: d };
    this.t = h?.t?.length === nTruck ? h.t.map(x => ({ ...x })) : Array.from({ length: nTruck }, () => ({ w: truck.km > 1e5 ? .25 + Math.random() * .25 : 0, f: 0 }));
    this.spare = h?.spare ?? 1; this.bau = trip?.bau || 0; this.r = trip?.r?.length === nTrailer ? trip.r.map(x => ({ ...x })) : Array.from({ length: nTrailer }, () => ({ w: .1 + Math.random() * .2, f: 0 }));
    this.stalled = !!h?.stalled;
  }
  get overall() { const p = this.p; return c01(p.motor * .35 + p.cambio * .2 + p.freio * .2 + p.lataria * .25); }
  get flats() { return this.t.filter(x => x.f).length + this.r.filter(x => x.f).length; }
  get bad() { return this.stalled || this.flats > 0 || this.bau > .4 || Object.values(this.p).some(v => v > .6); }
  // batida: d = dano novo; rear = pegou na carreta
  hit(d, rear) { const p = this.p; if (rear) { this.bau = c01(this.bau + d * 2.5); p.lataria = c01(p.lataria + d * .3); } else { p.lataria = c01(p.lataria + d * 1.9); p.motor = c01(p.motor + d * .8); p.cambio = c01(p.cambio + d * .4); p.freio = c01(p.freio + d * .6); } if (d > .05 && Math.random() < d * 2.5) return this.blow(rear); return null; }
  blow(trailer, i) { const a = trailer && this.r.length ? this.r : this.t, ok = a.filter(x => !x.f); const x = i !== undefined ? a[i] : ok[Math.random() * ok.length | 0]; if (!x || x.f) return null; x.f = 1; return a === this.r ? 'carreta' : 'cavalo'; }
  // km reais rodados. devolve aviso ou null
  wear(km, { load, brake, retarder, dirt, over, speed }) {
    const p = this.p, k = dirt ? 6 : 1; p.motor = c01(p.motor + km * 5e-6 * (.5 + load) * k); p.cambio = c01(p.cambio + km * 4e-6 * k); p.freio = c01(p.freio + km * (2e-6 + brake * 1.2e-4 * (retarder ? .4 : 1))); if (this.flats && speed > 11) { p.lataria = c01(p.lataria + km * 1.5e-3); p.freio = c01(p.freio + km * 1e-3); }
    let out = null; for (const a of [this.t, this.r]) for (const x of a) { if (x.f) continue; x.w = c01(x.w + km * 6e-5 * k * (1 + over)); if (Math.random() < km * 1.1e-5 * (1 + (x.w * 2.2) ** 3) * k * (1 + over)) { x.f = 1; out = a === this.r ? 'pneu da carreta' : 'pneu do cavalo'; } }
    if (!this.stalled && p.motor > .7 && Math.random() < km * .004 * (p.motor - .6) * 5) { this.stalled = true; out = 'motor'; } return out;
  }
  apply(rig, wheels, tw) { const p = this.p; rig.powK = this.stalled ? 0 : 1 - Math.max(0, p.motor - .35) * .8; rig.brkK = 1 - Math.max(0, p.freio - .25) * .65; rig.engine = !this.stalled; let pull = 0; this.t.forEach((x, i) => { if (x.f) pull += Math.sign(wheels[i]?.obj.position.z || 0) * (wheels[i]?.steer ? .07 : .025); }); this.r.forEach((x, i) => { if (x.f) pull += Math.sign(tw?.[i]?.obj.position.z || 0) * .01; }); rig.flat = this.flats; rig.pull = pull; rig.damage = this.overall; }
  toJSON() { return { p: this.p, t: this.t, spare: this.spare, stalled: this.stalled }; }
  trip() { return { bau: this.bau, r: this.r }; }
}
export const tirePrice = t => spec(t.id).used ? 780 : 1450;
export const partsPrice = (t, p, floor = 0) => { const W = { motor: .35, cambio: .2, freio: .2, lataria: .25 }; let s = 0; for (const k in W) s += Math.max(0, p[k] - floor) * W[k]; return s * spec(t.id).price * .11; };
export const bauPrice = b => b * 14000;
