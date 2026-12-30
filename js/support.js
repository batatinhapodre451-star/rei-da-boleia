// Assistência na estrada, oficina do posto e o mapinha do estado do conjunto.
import { DIESEL } from './data.js';
import { TOUCH, words } from './touch.js';
import { PARTS, tirePrice, partsPrice, bauPrice } from './health.js';
const brl = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const col = d => d > .6 ? '#ff5b45' : d > .3 ? '#f4b81c' : '#4fbf7b';
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
// vista de cima, frente para o alto. Só números e textos fixos entram no SVG.
export function schematic(H, tm, rm, labels) {
  const S = 11, cx = 40, gap = rm ? 1 : 0, top = tm.dims.front, hx = tm.hitch.x, Y = x => (top - x) * S + 6, TY = x => Y(hx + x) + gap * 8, tyre = (w, st, y) => { const z = w.obj.position.z, c = st.f ? '#ff5b45' : col(st.w * .75); return `<g><rect x="${(cx + z * S * 1.12 - 3.4).toFixed(1)}" y="${(y(w.obj.position.x) - 6).toFixed(1)}" width="6.8" height="12" rx="2" fill="${c}" stroke="#06120d"/>${st.f ? `<path d="M${(cx + z * S * 1.12 - 6).toFixed(1)} ${(y(w.obj.position.x) - 6).toFixed(1)}l12 12m0-12l-12 12" stroke="#fff" stroke-width="2"/>` : ''}</g>`; };
  const W = 2.5 * S * .8, h0 = Math.min(2.3, top) * S, x0 = cx - W / 2, end = rm ? TY(-rm.dims.rear) : Y(-tm.dims.rear); let s = '';
  s += `<rect x="${cx - 5}" y="${Y(top - 2)}" width="10" height="${(Y(-tm.dims.rear) - Y(top - 2)).toFixed(1)}" fill="#5b665f"/>`;
  if (rm) s += `<rect x="${x0}" y="${TY(rm.dims.front).toFixed(1)}" width="${W}" height="${((rm.dims.front + rm.dims.rear) * S).toFixed(1)}" rx="2" fill="${col(H.bau)}" fill-opacity=".45" stroke="${col(H.bau)}" stroke-width="1.6"/>`;
  s += `<rect x="${x0}" y="${Y(top)}" width="${W}" height="${h0.toFixed(1)}" rx="5" fill="${col(H.p.lataria)}" fill-opacity=".55" stroke="${col(H.p.lataria)}" stroke-width="1.6"/><rect x="${x0 + 4}" y="${Y(top) + 3}" width="${W - 8}" height="7" rx="2" fill="${H.stalled ? '#ff5b45' : col(H.p.motor)}"/><circle cx="${cx}" cy="${Y(top) + h0 - 6}" r="3.6" fill="${col(H.p.cambio)}"/>`;
  tm.wheels.forEach((w, i) => { if (H.t[i]) s += tyre(w, H.t[i], Y); }); if (rm) rm.wheels.forEach((w, i) => { if (H.r[i]) s += tyre(w, H.r[i], TY); });
  return `<svg viewBox="0 0 80 ${(end + 8).toFixed(0)}" role="img" aria-label="Estado do caminhão visto de cima">${s}</svg>`;
}
export class Support {
  constructor(g) { this.g = g; this.box = el('div', 'rb assist'); this.box.hidden = true; this.mini = el('div', 'rb minimapa'); this.mini.hidden = true; document.body.append(this.mini, this.box); this.on = true; this.mini.addEventListener('click', () => this.onmini?.()); addEventListener('keydown', e => { if (this.box.hidden) return; e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyG') { e.preventDefault(); this.close(); } }, true); }
  get open() { return !this.box.hidden; }
  tick(show) { const g = this.g(); const v = show && g.H && (this.on || g.H.bad); this.mini.hidden = !v; if (!v) return; const H = g.H, key = JSON.stringify([Object.values(H.p).map(x => x * 20 | 0), H.t.map(x => [x.f, x.w * 8 | 0]), H.r.map(x => [x.f, x.w * 8 | 0]), H.bau * 20 | 0, H.stalled, !!g.rm]); if (key === this.k) return; this.k = key; this.mini.innerHTML = schematic(H, g.tm, g.rm); const p = el('p', H.bad ? 'ruim' : '', words(H.stalled ? 'Motor parado. G: assistência' : H.flats ? (H.flats > 1 ? H.flats + ' pneus furados' : 'Pneu furado') + '. G: assistência' : H.bad ? 'Precisa de oficina. G: assistência' : 'G: assistência')); this.mini.append(p); }
  close() { this.box.hidden = true; this.g().resume(); }
  show(place) { // place: null (estrada) | {name, tipo}
    const g = this.g(), H = g.H, t = g.truck, road = !place, b = this.box; this.place = place; b.hidden = false; b.replaceChildren(); this.k = null;
    const card = el('section', 'assist-c'), left = el('div', 'assist-m'), right = el('div', 'assist-d'); left.innerHTML = schematic(H, g.tm, g.rm); right.append(el('h1', '', road ? 'Assistência na estrada' : place.tipo === 'garagem' ? 'Oficina da garagem' : 'Oficina do posto'), el('small', '', road ? 'O socorro vem até você. Leva tempo e custa mais que no posto.' : place.name));
    const list = el('ul', 'assist-l'), row = (n, d, txt) => { const li = el('li'), bar = el('i'); bar.style.setProperty('--v', Math.round((1 - d) * 100) + '%'); bar.style.setProperty('--c', col(d)); li.append(el('span', '', n), bar, el('b', '', txt || Math.round((1 - d) * 100) + '%')); list.append(li); };
    for (const k in PARTS) row(PARTS[k], k === 'motor' && H.stalled ? 1 : H.p[k], k === 'motor' && H.stalled ? 'Parado' : ''); const ty = (n, a) => { const f = a.filter(x => x.f).length, w = a.reduce((s, x) => s + x.w, 0) / (a.length || 1); row(n, f ? 1 : w, f ? f + (f > 1 ? ' furados' : ' furado') : ''); }; ty('Pneus do cavalo', H.t); if (g.rm) { row(g.job ? 'Carroceria da carreta' : 'Carreta', H.bau); ty('Pneus da carreta', H.r); row('Carga', g.rig.cargoDamage); } row('Diesel', 1 - g.rig.fuel / g.tank, Math.round(g.rig.fuel) + ' L'); right.append(list);
    const acts = el('div', 'assist-a'), add = (name, desc, price, hours, fn, main) => { const B = el('button', main ? 'primario' : ''); B.append(el('b', '', name), el('span', '', (price ? brl(price) : 'Sem custo') + (hours ? ', ' + (hours < 1 ? Math.round(hours * 60) + ' min' : hours.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' h') : '')), el('em', '', desc)); B.onclick = () => { try { fn(); } catch (e) { g.toast(e.message, 'erro'); return; } if (this.open) this.show(this.place); }; acts.append(B); };
    const tp = tirePrice(t), flats = H.flats, fix = () => { for (const a of [H.t, H.r]) for (const x of a) if (x.f) { x.f = 0; x.w = 0; } }, one = () => { const x = [...H.t, ...H.r].find(x => x.f); x.f = 0; x.w = .1; };
    const worn = [...H.t, ...H.r].filter(x => x.f || x.w > .5), done = m => { g.sync(); g.toast(m, 'ok'); };
    if (road) {
      if (flats && H.spare > 0) add('Trocar pelo estepe', 'Você mesmo troca. Estepes a bordo: ' + H.spare, 0, .7, () => { g.pass(.7); one(); H.spare--; done('Pneu trocado pelo estepe'); }, true);
      if (flats) add('Chamar o borracheiro', flats > 1 ? `Troca os ${flats} pneus furados aí mesmo` : 'Troca o pneu furado aí mesmo', flats * tp * 1.7 + 250, 1, () => { g.pay(flats * tp * 1.7 + 250, 'Borracheiro na estrada'); g.pass(1); fix(); done('Pneus no lugar. Pode seguir'); }, !H.spare);
      const q = partsPrice(t, H.p, .3) * 1.6 + 450; if (H.stalled || Object.values(H.p).some(v => v > .3)) add('Conserto rápido', 'O mecânico deixa tudo em pelo menos 70% e o motor funcionando', q, 1.5, () => { g.pay(q, 'Mecânico na estrada'); g.pass(1.5); for (const k in H.p) H.p[k] = Math.min(H.p[k], .3); H.stalled = false; done('Caminhão rodando de novo'); }, H.stalled);
      const L = Math.min(60, g.tank - g.rig.fuel); if (g.rig.fuel < g.tank * .15) add('Diesel de emergência', `Levam ${Math.round(L)} L no galão`, L * DIESEL * 1.8 + 200, .8, () => { g.pay(L * DIESEL * 1.8 + 200, 'Diesel de emergência'); g.pass(.8); g.rig.fuel += L; done('Diesel no tanque'); }, g.rig.fuel < 3);
      for (const w of g.towTargets()) add(w.city ? 'Guincho até a garagem' : 'Guincho até o posto', `${w.name}, a ${Math.round(w.km)} km. A carga vai junto`, w.price, w.hours, () => g.tow(w));
    } else {
      const full = place.tipo === 'garagem', q = partsPrice(t, H.p) * (full ? 1 : 1.15) + 120, dano = H.stalled || H.overall > .01; if (dano) add('Revisão completa', 'Motor, câmbio, freios e lataria em 100%', q, 2, () => { g.pay(q, 'Oficina: ' + place.name); g.pass(2); for (const k in H.p) H.p[k] = 0; H.stalled = false; done('Caminhão no jeito'); }, true);
      const qr = partsPrice(t, H.p, .3) * 1.15 + 80; if (H.stalled || Object.values(H.p).some(v => v > .3)) add('Conserto rápido', 'Só o necessário para seguir viagem, 70% ou mais', qr, .5, () => { g.pay(qr, 'Conserto rápido: ' + place.name); g.pass(.5); for (const k in H.p) H.p[k] = Math.min(H.p[k], .3); H.stalled = false; done('Dá para seguir'); });
      if (worn.length) add(worn.length > 1 ? `Trocar ${worn.length} pneus` : 'Trocar 1 pneu', 'Troca os furados e os que estão carecas', worn.length * tp, .3 + worn.length * .15, () => { g.pay(worn.length * tp, 'Pneus: ' + place.name); g.pass(.3 + worn.length * .15); for (const x of worn) { x.f = 0; x.w = 0; } done('Pneus novos'); }, flats > 0);
      if (H.spare < 2) add('Comprar estepe', 'Você leva até 2. A bordo: ' + H.spare, tp * .9, 0, () => { g.pay(tp * .9, 'Estepe'); H.spare++; done('Estepe guardado'); });
      if (g.rm && H.bau > .02) add('Consertar a carreta', 'Carroceria de volta a 100%', bauPrice(H.bau), 1, () => { g.pay(bauPrice(H.bau), 'Funilaria da carreta'); g.pass(1); H.bau = 0; done('Carreta consertada'); });
      const L = g.tank - g.rig.fuel; if (L > 3) add('Completar o tanque', Math.round(L) + ' L de diesel', L * DIESEL, .2, () => { g.pay(L * DIESEL, 'Diesel: ' + place.name); g.pass(.2); g.rig.fuel = g.tank; done('Tanque cheio'); });
    }
    if (!acts.children.length) acts.append(el('p', '', 'Tudo em ordem por aqui.')); right.append(acts); const c = el('button', 'fino', TOUCH ? 'Voltar para a estrada' : 'Voltar para a estrada (Esc)'); c.onclick = () => this.close(); right.append(c); card.append(left, right); b.append(card); (acts.querySelector('.primario') || c).focus();
  }
}
