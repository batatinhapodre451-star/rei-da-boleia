// Regras da carreira: fretes compatíveis com o caminhão, dinheiro, frota, empresa.
import { TRUCKS, TRAILERS, CARGO, CITIES, COMPANIES, START_MONEY, DIESEL } from './data.js';
import { Network, rng } from './network.js';
export const spec = id => TRUCKS.find(t => t.id === id);
export const money = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
export const UPGRADES = [
  { id: 'motor', name: 'Remapeamento do motor', desc: '15% mais potência e torque', f: .06, min: 6000 }, { id: 'freio', name: 'Freio reforçado', desc: 'Para 20% antes', f: .03, min: 3500 },
  { id: 'pneu', name: 'Pneu de chuva', desc: 'Mais aderência no molhado', f: .025, min: 3000 }, { id: 'eco', name: 'Kit econômico', desc: '12% menos diesel', f: .035, min: 4000 },
  { id: 'rastreador', name: 'Rastreador e seguro premium', desc: 'Libera carga 50% mais valiosa', f: .05, min: 5000 }, { id: 'tanque', name: 'Tanque extra', desc: '40% mais autonomia', f: .02, min: 2500 },
];
const uid = () => Math.random().toString(36).slice(2, 9);
export class Career {
  constructor(d) { Object.assign(this, d); }
  static create({ character, company, truckId, color, coop }) { const c = new Career({ v: 1, id: uid(), name: character.name, character, company, money: START_MONEY, xp: 0, rep: 50, city: company.hq, day: 1, hour: 8, coop: coop || null, trucks: [], active: null, history: [], debt: 0, seed: Math.random() * 1e9 | 0, done: 0, km: 0, weather: 'limpo' }); c.addTruck(truckId, color); return c; }
  toJSON() { const o = { ...this }; delete o.jobCache; delete o.ledger; return o; }
  get level() { return 1 + Math.floor(Math.sqrt(this.xp / 220)); }
  xpAt(l) { return (l - 1) ** 2 * 220; }
  get truck() { return this.trucks.find(t => t.uid === this.active) || this.trucks[0]; }
  tank(t) { return spec(t.id).tank * (t.up.includes('tanque') ? 1.4 : 1); }
  maxValue(t) { return spec(t.id).maxValue * (t.up.includes('rastreador') ? 1.5 : 1); }
  pay(v, text) { this.money += v; this.history.unshift({ day: this.day, text, amount: Math.round(v) }); this.history.length = Math.min(60, this.history.length); this.ledger?.(v); }
  spend(v, text) { if (v > this.money) throw new Error('Dinheiro insuficiente: faltam ' + money(v - this.money)); this.pay(-v, text); }
  addTruck(id, color) { const s = spec(id); if (!s) throw new Error('Caminhão não encontrado'); this.spend(s.price, 'Compra: ' + s.name); const t = { uid: uid(), id, color: color || s.colors[0], damage: s.used ? .12 : 0, fuel: s.tank * .8, km: s.used ? 180000 + (Math.random() * 6e5 | 0) : 0, up: [], plate: plate() }; this.trucks.push(t); this.active = t.uid; this.jobCache = null; return t; }
  sellPrice(t) { return Math.round(spec(t.id).price * (.72 - t.damage * .35)); }
  repairCost(t) { const worn = (t.hp?.t || []).filter(x => x.f || x.w > .5).length; return Math.round(Math.max(0, t.damage) * spec(t.id).price * .11 + (t.damage > .005 ? 150 : 0) + worn * (spec(t.id).used ? 780 : 1450)); }
  fix(t) { t.damage = 0; if (t.hp) { for (const k in t.hp.p) t.hp.p[k] = 0; for (const x of t.hp.t) if (x.f || x.w > .5) { x.f = 0; x.w = 0; } t.hp.spare = Math.max(1, t.hp.spare); t.hp.stalled = false; } }
  upCost(t, u) { return Math.round(Math.max(u.min, spec(t.id).price * u.f) / 100) * 100; }
  jobs(net) {
    const key = this.city + '|' + this.day + '|' + this.done + '|' + Math.floor(this.hour / 6); if (this.jobCache?.key === key) return this.#check(this.jobCache.list);
    let h = this.seed; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); const R = rng(h), pick = a => a[R() * a.length | 0], list = [], t = spec(this.truck.id);
    const fits = CARGO.filter(c => c.ton[0] <= t.maxTon && c.value[0] <= this.maxValue(this.truck)), best = fits.filter(c => c.ton[1] >= t.maxTon * .35), near = net.city[this.city].radials.map(r => r.end ? r.e.a : r.e.b);
    for (let i = 0; i < 16; i++) {
      const own = i < 10, c = own ? pick(best.length && i % 3 ? best : fits) : pick(CARGO), to = i < 5 ? pick(near) : pick(CITIES.filter(x => x.id !== this.city)).id, q = R(), hiT = own ? Math.min(c.ton[1], t.maxTon) : c.ton[1], hiV = own ? Math.min(c.value[1], this.maxValue(this.truck)) : c.value[1];
      const ton = Math.round((c.ton[0] + (hiT - c.ton[0]) * q) * 10) / 10, value = Math.round((c.value[0] + (hiV - c.value[0]) * R()) / 500) * 500, dist = net.route(this.city, to).dist, km = Math.round(dist * Network.KM / 1000);
      const pay = Math.round((900 + km * (3.6 + ton * .22) * c.rate * (.92 + R() * .2) * (1 + this.rep / 500) * (1 + Math.min(.3, this.level * .015)) + value * .004) / 10) * 10;
      list.push({ id: key + i, cargo: c, from: this.city, to, company: pick(COMPANIES), dest: pick(COMPANIES), ton, value, km, dist, pay, hours: Math.round(4 + km / 52), trailer: TRAILERS[c.trailer] });
    }
    this.jobCache = { key, list }; return this.#check(list);
  }
  #check(list) { const s = spec(this.truck.id), mv = this.maxValue(this.truck); for (const j of list) { j.why = ''; if (j.ton > s.maxTon) j.why = `Peso demais: o ${s.name} puxa até ${s.maxTon} t`; else if (j.value > mv) j.why = `Seguradora libera até ${money(mv)} neste caminhão`; else if (this.truck.damage > .7) j.why = 'Caminhão precisa de oficina antes de carregar'; j.ok = !j.why; const n = !j.ok && TRUCKS.find(t => t.maxTon >= j.ton && t.maxValue >= j.value); j.truckNeeded = n ? n.id : null; } return list; }
  settle(job, r) { // r: {cargoDamage, late (h), fines}
    const cut = Math.min(1, r.cargoDamage * 2.2), lateCut = Math.min(.6, Math.max(0, r.late) * .06), base = job.pay * (1 - lateCut), damageCost = Math.round(job.pay * cut), bonus = r.cargoDamage < .02 && r.late <= 0 ? Math.round(job.pay * .08) : 0, total = Math.round(base - damageCost + bonus), before = this.level;
    this.pay(total, `Frete ${job.cargo.name}: ${CITIES.find(c => c.id === job.to).name}`); const xp = Math.round(job.km * .35 * job.cargo.rate + bonus / 60); this.xp += xp; this.rep = Math.max(0, Math.min(100, this.rep + (cut > .3 ? -8 : cut > .08 ? -2 : 3) - (r.late > 0 ? 4 : 0))); this.done++; this.city = job.to; this.jobCache = null;
    return { ok: cut < .9, cargo: job.cargo.name, to: CITIES.find(c => c.id === job.to).name, pay: Math.round(base), bonus, fines: r.fines, damageCost, xp, levelUp: this.level > before ? this.level : null, late: Math.max(0, r.late), total };
  }
}
const plate = () => { const L = () => 'ABCDEFGHJKLMNPQRSTUVXZ'[Math.random() * 22 | 0], N = () => Math.random() * 10 | 0; return L() + L() + L() + N() + L() + N() + N(); };
export { DIESEL };
