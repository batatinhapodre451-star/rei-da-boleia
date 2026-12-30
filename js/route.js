// GPS: monta a linha da rota e as manobras, a partir de qualquer ponto da malha.
import { HUB } from './network.js';
const TAU = Math.PI * 2, norm = a => ((a % TAU) + TAU) % TAU;
export function buildRoute(net, x, z, pad, heading = 0) {
  const P = [], M = []; const add = (p, y) => { const l = P[P.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.z) > 1) P.push([p.x, p.z, p.y ?? y]); };
  const mark = (text, turn) => M.push({ i: Math.max(0, P.length - 1), text, turn });
  const edge = (e, s0, s1) => { const d = Math.sign(s1 - s0) || 1, off = d * e.lanes[e.lanes.length - 1]; for (let s = s0; (s1 - s) * d > 0; s += 15 * d) add(net.at(e, s, off)); add(net.at(e, s1, off)); };
  const cross = (c, e) => { const p = net.at(e, e.a === c.id ? c.ringR : e.len - c.ringR); return norm(Math.atan2(p.z - c.z, p.x - c.x)); };
  const ringTo = (c, a0, a1) => { let d = norm(a1 - a0); if (d > Math.PI) d -= TAU; const R = c.ringR, off = Math.sign(d) * c.ring.lanes[1], n = Math.max(2, Math.ceil(Math.abs(d) * R / 15)); for (let i = 0; i <= n; i++) add(net.at(c.ring, norm(a0 + d * i / n) * R, off)); return Math.sign(d); };
  const hub = (c, a0, a1) => { a1 = norm(a1); a0 = norm(a0); while (a1 > a0 - .3) a1 -= TAU; const n = Math.max(3, Math.ceil((a0 - a1) / .25)); for (let i = 1; i < n; i++) { const a = a0 + (a1 - a0) * i / n; add({ x: c.x + Math.cos(a) * 26, z: c.z + Math.sin(a) * 26, y: c.elev }); } };
  const dest = net.city[pad.city], dA = norm(pad.s / dest.ringR), n = net.nearest(x, z), here = net.cityAt(x, z, 420); add({ x, z, y: n?.y ?? 0 });
  let from, inEdge = null, inEnd = 0;
  if (n && !n.e.loop && !(here && Math.hypot(x - here.x, z - here.z) < here.ringR - 30)) { // na rodovia: escolhe a melhor ponta
    const e = n.e, da = net.route(e.a, dest.id).dist + n.s, db = net.route(e.b, dest.id).dist + e.len - n.s, fwd = Math.cos(heading) * e.tx[n.i] + Math.sin(heading) * e.tz[n.i] >= 0; from = da + (fwd ? 250 : 0) < db + (fwd ? 0 : 250) ? e.a : e.b; inEdge = e; inEnd = from === e.a ? 0 : 1; if ((from === e.b) !== fwd) mark('Faça o retorno assim que puder', 'esq');
  } else from = (here || dest).id;
  const legs = net.route(from, dest.id).legs, cityName = id => net.city[id].name;
  const finish = (c, e) => { const a = cross(c, e), R = c.ringR; edge(e, e.a === c.id ? Math.min(e.len, Math.max(R, 0)) : e.len - R, e.a === c.id ? R : e.len - R); let d = norm(dA - a); mark('Entre na Av. Perimetral', d > Math.PI ? 'dir' : 'esq'); ringTo(c, a, dA); mark('Entre no ' + pad.name, 'dir'); };
  if (!inEdge) { const c = net.city[from], a = norm(Math.atan2(z - c.z, x - c.x)); if (!legs.length) { ringTo(c, a, dA); mark('Entre no ' + pad.name, 'dir'); } else { const e = legs[0].e, b = cross(c, e); const s = ringTo(c, a, b); mark('Pegue a ' + e.name + ' sentido ' + cityName(legs[0].dir > 0 ? e.b : e.a), s > 0 ? 'esq' : 'dir'); inEdge = e; inEnd = legs[0].dir > 0 ? 1 : 0; const l = legs.shift(); let c2 = net.city[inEnd ? e.b : e.a], stop = legs.length ? HUB : c2.ringR; edge(e, l.dir > 0 ? c.ringR : e.len - c.ringR, inEnd ? e.len - stop : stop); } }
  else { const c2 = net.city[from], stop = legs.length ? HUB : c2.ringR; edge(inEdge, n.s, inEnd ? inEdge.len - stop : stop); }
  if (inEdge) { let cur = inEdge, end = inEnd; for (let k = 0; k < legs.length; k++) { const l = legs[k], c = net.city[end ? cur.b : cur.a]; mark('Na rotatória, siga ' + l.e.name + ' sentido ' + cityName(l.dir > 0 ? l.e.b : l.e.a), 'rotatoria'); const p0 = net.at(cur, end ? cur.len - HUB : HUB), p1 = net.at(l.e, l.dir > 0 ? HUB : l.e.len - HUB); hub(c, Math.atan2(p0.z - c.z, p0.x - c.x), Math.atan2(p1.z - c.z, p1.x - c.x)); cur = l.e; end = l.dir > 0 ? 1 : 0; const stop = k === legs.length - 1 ? net.city[end ? cur.b : cur.a].ringR : HUB; edge(cur, l.dir > 0 ? HUB : cur.len - HUB, end ? cur.len - stop : stop); } finish(net.city[end ? cur.b : cur.a], cur); }
  add(pad); mark('Chegada', 'reto'); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, M, S, len: S[S.length - 1], i: 0 };
}
export function follow(r, x, z) { let b = r.i, bd = 1e18; for (let i = Math.max(0, r.i - 6); i < Math.min(r.P.length, r.i + 40); i++) { const d = (r.P[i][0] - x) ** 2 + (r.P[i][1] - z) ** 2; if (d < bd) { bd = d; b = i; } } r.i = b; const m = r.M.find(m => m.i > b) || r.M[r.M.length - 1]; return { off: Math.sqrt(bd), left: r.len - r.S[b], dist: Math.max(0, r.S[m.i] - r.S[b]), text: m.text, turn: m.turn }; }
