// Habilidades, cansaço, funcionários, garagens, conquistas e carreira salva na versão antiga.
import assert from 'assert'; import { Network } from '../js/network.js'; import { Career, spec } from '../js/state.js'; import { TRUCKS } from '../js/data.js'; import { dayGross, salary, GARAGE_PRICE } from '../js/progress.js';
const net = new Network(), mk = () => Career.create({ character: { name: 'x' }, company: { hq: 'sp', name: 'e' }, truckId: 'mb1113' });
const old = JSON.parse(JSON.stringify(mk())); for (const k of ['sk', 'staff', 'garages', 'ach', 'st', 'awake', 'paidDay']) delete old[k]; old.day = 9; old.xp = 2000; const o = new Career(old); assert(o.points === o.level - 1 && o.garages[0] === 'sp' && o.newDays() === null);
let c = mk(); assert.throws(() => c.learn('eco')); let j = c.jobs(net).filter(x => x.tag); assert(j.length === 4 && j.every(x => !x.ok)); c.xp = 220 * 36; const p = c.points; c.learn('urgente'); assert(c.points === p - 1); assert(c.jobs(net).some(x => x.tag === 'urgente' && x.ok)); for (let i = 0; i < 4; i++) c.learn('urgente'); assert.throws(() => c.learn('urgente'));
c.tire(14); assert(c.awake === 1); c = new Career(JSON.parse(JSON.stringify(c))); assert(c.skill('urgente') === 5 && c.awake === 1);
c.money = 1e7; const L = c.candidates(); assert.deepEqual(L, c.candidates()); c.hire(L[0].id); c.hire(L[1].id); assert.throws(() => c.hire(L[2].id), /vaga/); c.buyGarage('rio'); assert(c.slots === 4); assert.throws(() => c.buyGarage('rio')); c.hire(L[2].id);
const mine = c.truck.uid; assert.throws(() => c.assign(L[0].id, mine)); const t = c.addTruck('fh540'); c.active = mine; c.assign(L[0].id, t.uid); assert.throws(() => c.assign(L[1].id, t.uid)); const m0 = c.money; c.day += 3; const r = c.newDays(); assert(r.days === 3 && c.money - m0 === r.net && c.newDays() === null);
for (const s of TRUCKS) console.log(s.name.padEnd(22), 'lucro/dia', Math.round(dayGross(s.price, 1) - salary(1)), 'a', Math.round(dayGross(s.price, 5) - salary(5)), 'paga em', Math.round(s.price / (dayGross(s.price, 3) - salary(3))), 'dias');
for (const s of TRUCKS) assert(dayGross(s.price, 1) * .75 > salary(1)); 
const J = c.jobs(net).find(x => x.ok); const q = c.settle(J, { cargoDamage: 0, late: -1, fines: 0 }); assert(q.stars === 5 && c.st.perfeitas === 1); assert(c.achieve().some(a => a.id === 'primeira') && c.achieve().length === 0);
for (const to of net.cities) for (const x of c.jobs(net)) { const drive = x.km / 72, sleep = 8 * Math.floor(drive / 13); assert(x.hours > drive + sleep, `prazo impossível ${x.km} km ${x.tag} ${x.hours}`); }
console.log('progresso ok');
