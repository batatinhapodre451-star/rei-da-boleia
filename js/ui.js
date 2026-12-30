// Interface do jogo: telas, HUD, mapa. DOM puro. Todo texto dinâmico entra por textContent.
import { TOUCH, words } from './touch.js';
import { BRANDS, TRUCKS, TRAILERS, CHARACTER, START_MONEY, WEATHER, CITIES } from './data.js';

const NF = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }), N1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const num = v => NF.format(Math.round(v || 0)), brl = v => (v < 0 ? '- ' : '') + 'R$ ' + num(Math.abs(v || 0)), pct = v => Math.round((v || 0) * 100) + '%';
const cl01 = v => Math.max(0, Math.min(1, v || 0));
const mins = m => { m = Math.max(0, Math.round(m || 0)); return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; };
const SPEC = Object.fromEntries(TRUCKS.map(t => [t.id, t])), specOf = s => typeof s === 'string' ? SPEC[s] : s;
const CIDADE = Object.fromEntries(CITIES.map(c => [c.id, c])), cidade = id => CIDADE[id]?.name || id || '';
const cidadeUf = id => CIDADE[id] ? `${CIDADE[id].name}, ${CIDADE[id].uf}` : id || '';
const full = s => s ? `${BRANDS[s.brand].name} ${s.name}` : '';
const CORES = ['#0b6b43', '#f4b81c', '#c9301f', '#1c4f8f', '#f1ede0', '#22282b', '#e07b1a', '#6d7d87'];
const COR_NOME = { '#0b6b43': 'verde', '#f4b81c': 'amarelo', '#c9301f': 'vermelho', '#1c4f8f': 'azul', '#f1ede0': 'branco', '#22282b': 'preto', '#e07b1a': 'laranja', '#6d7d87': 'cinza' };
const FRASES = ['Não me siga, eu também estou perdido.', 'Na subida você me aperta, na descida a gente conversa.', 'Se a estrada fosse fácil, chamava rua.', 'Saudade é o pedágio de quem parte.', 'Devagar eu chego. Correndo, talvez.', 'Quem tem pressa sai de véspera.'];
const TIPOS = {
  skin: 'Pele', body: ['Corpo', 'Masculino', 'Feminino'], hair: ['Cabelo', 'Curto', 'Médio', 'Longo', 'Cacheado', 'Careca'], hairColor: 'Cor do cabelo',
  beard: ['Barba', 'Sem barba', 'Bigode', 'Barba cheia', 'Cavanhaque'], hat: ['Chapéu', 'Nenhum', 'Boné', 'Chapéu de palha'], shirt: 'Camisa', pants: 'Calça',
};

// h('tag.classe', {props}, ...filhos)
function h(sel, p, ...kids) {
  const [tag, ...cls] = sel.split('.'), el = document.createElement(tag || 'div'); if (cls.length) el.className = cls.join(' ');
  if (p && (typeof p !== 'object' || p instanceof Node || Array.isArray(p))) { kids.unshift(p); p = null; }
  for (const k in p || {}) { const v = p[k]; if (v == null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'style') el.style.cssText = v; else if (k in el && !['list', 'form'].includes(k)) el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
  el.append(...kids.flat(9).filter(k => k != null && k !== false).map(k => k instanceof Node ? k : String(k))); return el;
}
const svg = (html, cls = '') => { const s = document.createElement('span'); s.className = 'svg ' + cls; s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; }; // só recebe SVG fixo deste arquivo
// filete pintado à mão, a assinatura visual do jogo
const FIL = `<g fill="none" stroke-linecap="round"><path stroke="var(--amarelo)" stroke-width="3" d="M150 20C120 20 112 4 92 4c-14 0-18 15-6 16 9 1 10-9 3-9M150 20C120 20 112 36 92 36c-14 0-18-15-6-16"/><path stroke="var(--vermelho)" stroke-width="3" d="M86 20C60 20 52 8 34 9c-10 1-10 12-1 11M86 20C60 20 52 32 34 31c-10-1-10-12-1-11"/><path stroke="var(--branco)" stroke-width="2" d="M118 20H4"/></g><path fill="var(--amarelo)" d="M60 20c8-7 14-7 20 0-6 7-12 7-20 0z"/>`;
const filete = () => svg(`<svg viewBox="0 0 320 40">${FIL}<g transform="matrix(-1 0 0 1 320 0)">${FIL}</g><path fill="var(--vermelho)" stroke="var(--branco)" stroke-width="2" d="M160 7l11 13-11 13-11-13z"/></svg>`, 'filete');
const marca = () => h('div.marca', h('div.marca-nome', h('span', 'Rei da'), h('strong', 'Boleia')), filete());
function truckSvg(s, cor) {
  const cab = { classic: 'M92 46V22q0-5 5-5h17l7 14 17 3q4 1 4 6v6z', flat: 'M98 46V16q0-4 4-4h27q5 0 6 5l3 29z', mid: 'M94 46V12q0-5 5-5h27q6 0 8 6l5 33z', high: 'M92 46V8q0-6 6-6h27q7 0 9 8l5 36z' }[s.body];
  const win = { classic: 'M104 21h8l5 10h-13z', flat: 'M114 17h13q3 0 4 4l1 9h-18z', mid: 'M112 16h14q4 0 5 5l2 9h-21z', high: 'M112 17h14q4 0 5 5l2 9h-21z' }[s.body];
  const w = x => `<circle cx="${x}" cy="49" r="8.5" fill="#101614"/><circle cx="${x}" cy="49" r="4" fill="#b9beb8"/>`;
  return svg(`<svg viewBox="0 0 150 60"><path fill="#4a5550" d="M14 40h84v6H14z"/><path fill="#8b9590" d="M66 40h20v9H66zM20 35h30v4H20z"/><path style="fill:${/^#[0-9a-f]{3,8}$/i.test(cor) ? cor : '#ccc'}" stroke="#0007" d="${cab}"/><path fill="#10201c" d="${win}"/><path fill="#0004" d="M94 39h46v2H94z"/>${w(30)}${s.axles > 2 ? w(50) : ''}${w(122)}</svg>`, 'camiao');
}
const IC = {
  low: '<path d="M10 5c5 0 8 3 8 7s-3 7-8 7zM8 7L2 9M8 11l-6 2M8 15l-6 2"/>', high: '<path d="M10 5c5 0 8 3 8 7s-3 7-8 7zM8 7H1M8 12H1M8 17H1"/>', left: '<path d="M11 4l-8 8 8 8v-5h9V9h-9z"/>', right: '<path d="M13 4l8 8-8 8v-5H4V9h9z"/>',
  wiper: '<path d="M3 10q9-8 18 0l-3 6q-6-4-12 0zM12 18L7 9"/>', ret: '<circle cx="12" cy="12" r="6"/><path d="M12 9v4M4 5q-3 7 0 14M20 5q3 7 0 14"/>', park: '<circle cx="12" cy="12" r="8"/><path d="M10 16V8h3a2.4 2.4 0 010 5h-3"/>', cruise: '<path d="M4 17a9 9 0 1116 0M12 14l4-5"/>',
  reto: '<path d="M12 21V4M6 10l6-6 6 6"/>', esq: '<path d="M18 21v-8q0-4-4-4H5M10 4L5 9l5 5"/>', dir: '<path d="M6 21v-8q0-4 4-4h9M14 4l5 5-5 5"/>', rotatoria: '<circle cx="12" cy="11" r="5"/><path d="M12 22v-6M16 7l4-4M16 3h4v4"/>',
};
const ic = (k, c = '') => svg(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${IC[k]}</svg>`, 'ic ' + c);

// ---------- mapa ----------
class MapArt {
  constructor(net) {
    this.net = net; const xs = net.cities.map(c => c.x), zs = net.cities.map(c => c.z); this.b = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    this.edges = net.edges.map(e => { const p = new Path2D(), st = 3; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < e.n + st - 1; i += st) { const k = Math.min(i, e.n - 1), x = e.x[k], z = e.z[k]; i ? p.lineTo(x, z) : p.moveTo(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { e, p, x0, x1, z0, z1 }; });
    const l = this.land = new Path2D(), far = this.b.x0 - 60000; l.moveTo(far, this.b.z0 - 40000); const zA = this.b.z0 - 6000, zB = this.b.z1 + 6000;
    if (net.coast) { let x = this.b.x1; for (let z = zA; z <= zB; z += 260) { for (let k = 0; k < 7; k++) x += net.coast(x, z) * .8; if (z === zA) l.lineTo(x, this.b.z0 - 40000); l.lineTo(x, z); } l.lineTo(x, this.b.z1 + 40000); } else { l.lineTo(1e5, this.b.z0 - 4e4); l.lineTo(1e5, this.b.z1 + 4e4); }
    l.lineTo(far, this.b.z1 + 40000); l.closePath();
  }
  fit(w, hh, pts, m = 30) { const xs = pts.map(p => p.x), zs = pts.map(p => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, s: Math.min((w - m * 2) / Math.max(800, x1 - x0), (hh - m * 2) / Math.max(800, z1 - z0)) }; }
  // v:{x,z,s,rot}  o:{route,routeEdges,me,peers,traffic,labels,facil,cy,hot}
  draw(cv, v, o = {}) {
    const K = o.k || 1, dpr = Math.min(2, devicePixelRatio || 1) * K, w = cv.clientWidth / K, H = cv.clientHeight / K; if (!w || !H) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'), cx = w / 2, cy = o.cy ? H * o.cy : H / 2, rot = v.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot), R = Math.hypot(w, H) / v.s;
    const S = (x, z) => { const a = (x - v.x) * v.s, b = (z - v.z) * v.s; return [cx + a * cs - b * sn, cy + a * sn + b * cs]; };
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#16394a'; c.fillRect(0, 0, w, H);
    c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(v.s, v.s); c.translate(-v.x, -v.z); c.lineJoin = c.lineCap = 'round';
    c.fillStyle = '#17352a'; c.fill(this.land); c.strokeStyle = '#4c8573'; c.lineWidth = 1.2 / v.s; c.stroke(this.land);
    const vis = this.edges.filter(k => k.x1 > v.x - R && k.x0 < v.x + R && k.z1 > v.z - R && k.z0 < v.z + R), near = v.s > .05;
    for (const pass of [0, 1]) for (const k of vis) { const d = k.e.type === 'dual', wd = near ? k.e.half * 2 * v.s + 2 : d ? 3 : 1.8; if (k.e.loop && v.s < .012) continue; c.lineWidth = (wd + (pass ? 0 : 2.5)) / v.s; c.strokeStyle = pass ? near ? '#8d9a93' : d ? '#e3b23a' : '#c9cec4' : '#0a1812'; c.stroke(k.p); }
    if (o.routeEdges) { c.strokeStyle = '#fff'; c.lineWidth = 6 / v.s; const ps = this.edges.filter(k => o.routeEdges.includes(k.e)); ps.forEach(k => c.stroke(k.p)); c.strokeStyle = '#e2402c'; c.lineWidth = 3.4 / v.s; ps.forEach(k => c.stroke(k.p)); }
    if (o.route?.length > 1) { c.beginPath(); o.route.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = '#e2402c'; c.lineWidth = (near ? 7 : 4) / v.s; c.stroke(); }
    c.restore(); c.textBaseline = 'middle'; c.textAlign = 'center';
    if (o.paises) { c.fillStyle = '#ffffff1c'; c.font = `700 ${Math.max(16, 2100 * v.s)}px "Oleo Script",cursive`; for (const [n, a, b] of [['Brasil', -5600, -6300], ['Argentina', -24500, 14500], ['Chile', -38600, 15500]]) { const p = S(a, b); c.fillText(n, p[0], p[1]); } }
    if (o.facil && v.s > .02) for (const f of this.net.facilities) { const [x, y] = S(f.x, f.z); if (x < 0 || y < 0 || x > w || y > H) continue; const k = FAC[f.type]; if (!k) continue; c.fillStyle = k[1]; c.beginPath(); c.roundRect(x - 8, y - 8, 16, 16, 4); c.fill(); c.fillStyle = k[2]; c.font = '800 11px Overpass,Arial'; c.fillText(k[0], x, y + 1); }
    for (const t of o.traffic || []) { const [x, y] = S(t[0], t[1]); c.fillStyle = '#dfe5df99'; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
    if (o.labels) { const used = []; for (const q of [...this.net.cities].sort((a, b) => (o.hot?.includes(b.id) || 0) - (o.hot?.includes(a.id) || 0) || b.size - a.size)) { const hot = o.hot?.includes(q.id); if (o.hot && !hot && o.onlyHot) continue; const [x, y] = S(q.x, q.z); if (x < -60 || y < -20 || x > w + 60 || y > H + 20) continue; c.fillStyle = hot ? '#f4b81c' : '#f4f1e6'; c.strokeStyle = '#0a1812'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, hot ? 6 : 2.5 + q.size, 0, 7); c.fill(); c.stroke(); c.font = `${hot ? 800 : 700} ${hot ? 14 : 13}px Overpass,Arial`; const tw = c.measureText(q.name).width, L = x + tw + 14 > w; const bx = L ? x - tw - 10 : x + 10; if (used.some(u => bx < u[2] && bx + tw > u[0] && Math.abs(y - u[1]) < 14)) continue; used.push([bx, y, bx + tw]); c.textAlign = 'left'; c.lineWidth = 4; c.strokeText(q.name, bx, y + 1); c.fillText(q.name, bx, y + 1); c.textAlign = 'center'; } }
    for (const p of o.peers || []) { if (p.x == null) continue; let [x, y] = S(p.x, p.z); x = Math.max(10, Math.min(w - 10, x)); y = Math.max(10, Math.min(H - 10, y)); c.fillStyle = '#5bb8ff'; c.strokeStyle = '#06131d'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.stroke(); c.font = '700 12px Overpass,Arial'; c.lineWidth = 3; const n = String(p.name || '').slice(0, 14); c.strokeText(n, x, y - 13); c.fillText(n, x, y - 13); }
    if (o.me) { const [x, y] = S(o.me.x, o.me.z); c.save(); c.translate(x, y); c.rotate((o.me.heading || 0) + rot + Math.PI / 2); c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fillStyle = '#f4b81c'; c.strokeStyle = '#1b1503'; c.lineWidth = 2; c.fill(); c.stroke(); c.restore(); }
  }
}
const FAC = { posto: ['P', '#1c4f8f', '#fff'], pedagio: ['$', '#f4b81c', '#1b1503'], balanca: ['B', '#f4f1e6', '#17231d'], aduana: ['A', '#c9301f', '#fff'], garagem: ['G', '#0b6b43', '#fff'], deposito: ['C', '#e07b1a', '#1b1503'] };
const FAC_NOME = { posto: 'Posto', pedagio: 'Pedágio', balanca: 'Balança', aduana: 'Aduana', garagem: 'Garagem', deposito: 'Terminal de cargas' };

export class UI {
  constructor(root, api) {
    this.root = root; this.api = api; this.screen = null; this.st = {}; this.tok = 0; root.classList.add('rb');
    this.elHud = h('div.hud', { hidden: true }); this.elScr = h('div.telas'); this.elPrompt = h('div.acao', { hidden: true, role: 'status' }); this.elToast = h('div.toasts', { role: 'status', 'aria-live': 'polite' });
    this.elLoad = h('div.carga', { hidden: true }, marca(), h('p'), h('div.trilho', h('i')), h('div.lameiro', FRASES[Date.now() % FRASES.length])); this.elModal = h('div.modal', { hidden: true });
    root.append(this.elHud, this.elScr, this.elPrompt, this.elLoad, this.elModal, this.elToast); this.#hud();
    addEventListener('keydown', e => this.#key(e), true); addEventListener('resize', () => this.onresize?.());
  }
  // ---------- infraestrutura ----------
  get map() { return this._map ||= this.api.net ? new MapArt(this.api.net) : null; }
  get escala() { return Math.max(1, Math.min(innerWidth / 1500, innerHeight / 800)); }
  #key(e) {
    const t = e.target, txt = t?.matches?.('input:not([type=range]):not([type=checkbox]),textarea'), inChat = t === this.chatIn;
    if (!this.screen && this.elModal.hidden && !inChat) { if (e.key === 'Enter' && !e.repeat && !this.elHud.hidden && this.online()) { e.preventDefault(); e.stopImmediatePropagation(); this.openChat(); } return; }
    e.stopImmediatePropagation();
    if (inChat) { if (e.key === 'Enter') { const v = this.chatIn.value.trim(); if (v) this.run(() => this.api.sendChat(v)); this.closeChat(); e.preventDefault(); } else if (e.key === 'Escape') this.closeChat(); return; }
    if (e.key === 'Escape') { e.preventDefault(); if (e.repeat) return; return this.elModal.hidden ? this.onesc?.() : this.modalEsc?.(); }
    const scope = this.elModal.hidden ? this.elScr : this.elModal, F = [...scope.querySelectorAll('button:not(:disabled),input:not(:disabled),select,[tabindex="0"]')].filter(x => x.offsetParent);
    if (e.key === 'Tab') { const i = F.indexOf(document.activeElement); if (F.length && (i < 0 || (e.shiftKey ? i === 0 : i === F.length - 1))) { e.preventDefault(); F[i < 0 ? 0 : e.shiftKey ? F.length - 1 : 0].focus(); } return; }
    if ((e.key === 'Enter' || e.key === ' ') && t?.matches?.('tr[tabindex]')) { e.preventDefault(); return t.click(); }
    const d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 2, ArrowLeft: -2 }[e.key];
    if (d && !txt && !t?.matches?.('select,input[type=range],canvas')) { const g = t?.closest?.('[data-nav]') || scope.querySelector('[data-nav]'); if (!g) return; if (Math.abs(d) === 2 && g.dataset.nav !== 'h') return; const L = F.filter(x => g.contains(x)); if (!L.length) return; e.preventDefault(); const i = L.indexOf(t); L[i < 0 ? 0 : (i + Math.sign(d) + L.length) % L.length].focus(); }
  }
  online() { try { return this.api.room?.()?.state === 'ok'; } catch { return false; } }
  // executa uma chamada de api; erro vira aviso
  async run(fn, btn) { if (btn) { if (btn.dataset.busy) return; btn.dataset.busy = 1; btn.setAttribute('aria-busy', 'true'); } try { const r = await fn(); return r === undefined ? true : r; } catch (e) { console.warn(e); this.toast(e?.message || 'Algo deu errado. Tente de novo.', 'erro'); return null; } finally { if (btn) { delete btn.dataset.busy; btn.removeAttribute('aria-busy'); } } }
  async get(k, ...a) { try { return await this.api[k]?.(...a); } catch (e) { console.warn(e); this.toast(e?.message || 'Não deu para carregar esta parte.', 'erro'); } }
  btn(txt, fn, cls = '', p = {}) { const b = h('button' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', 'data-k': 'b:' + txt, ...p }, txt); b.addEventListener('click', () => { this.api.sound?.('click'); this.run(() => fn(b), b); }); return b; }
  pv(kind, ...a) { try { Promise.resolve(this.api[kind]?.(...a)).catch(() => { }); } catch (e) { console.warn(e); } }
  async show(tela, dados) {
    const same = tela === this.screen; if (!same) { this.prev = this.screen; this.dados = dados; } else if (dados) this.dados = dados;
    this.screen = tela; const tok = ++this.tok, foc = same && document.activeElement?.dataset?.k, sc = same ? [...this.elScr.querySelectorAll('[data-sc]')].map(x => [x.dataset.sc, x.scrollTop]) : [];
    this.onesc = null; const fn = this['t_' + tela]; if (!fn) return console.warn('tela desconhecida', tela);
    let el; try { el = await fn.call(this, this.dados || {}); } catch (e) { console.error(e); this.toast(e.message, 'erro'); return; }
    if (tok !== this.tok) return; this.onresize = null; this.elScr.replaceChildren(el); this.elScr.dataset.tela = tela; this.root.dataset.tela = tela; if (same) el.classList.add('sem-anim');
    for (const [k, v] of sc) { const q = this.elScr.querySelector(`[data-sc="${k}"]`); if (q) q.scrollTop = v; }
    el.aftermount?.(); const f = (foc && this.elScr.querySelector(`[data-k="${CSS.escape(foc)}"]`)) || (!same || foc ? this.elScr.querySelector('[data-auto]') : null); f?.focus({ preventScroll: !!foc });
  }
  refresh() { if (!this.screen || this.screen === 'login') return; const a = document.activeElement; if (a && this.elScr.contains(a) && a.matches('input[type=text],input[type=number],input[type=range],select')) return; return this.show(this.screen); }
  hide() { this.tok++; this.screen = null; this.onesc = this.onresize = null; this.elScr.replaceChildren(); delete this.root.dataset.tela; if (this.root.contains(document.activeElement)) document.activeElement.blur(); }
  toast(texto, tipo = '') { texto = words(texto); const t = h('div.toast', { 'data-tipo': tipo }, texto); this.elToast.append(t); while (this.elToast.children.length > 4) this.elToast.firstChild.remove(); setTimeout(() => t.classList.add('sai'), 4200); setTimeout(() => t.remove(), 4600); }
  loading(texto, v) { const l = this.elLoad; if (texto == null || texto === false || v >= 1) { l.hidden = true; return; } l.hidden = false; l.children[1].textContent = texto; l.querySelector('i').style.transform = `scaleX(${cl01(v)})`; }
  prompt(t) { this.onprompt?.(t); if (t === this._pt) return; this._pt = t; const p = this.elPrompt; p.hidden = !t; if (!t) return; const m = /^(.*?Pressione )(\S+)(.*)$/s.exec(t); p.replaceChildren(...(m ? [h('span', m[1]), h('kbd', m[2]), h('span', m[3])] : [t])); }
  ask(titulo, texto, ok, perigo) { return new Promise(r => { const fim = v => { this.elModal.hidden = true; this.modalEsc = null; this.elModal.replaceChildren(); back?.focus?.(); r(v); }, back = document.activeElement; const n = h('button', { type: 'button', onclick: () => fim(false) }, 'Cancelar'); this.elModal.replaceChildren(h('div.placa.dialogo', { role: 'alertdialog', 'aria-label': titulo }, h('h2', titulo), h('p', texto), h('div.acoes', { 'data-nav': 'h' }, n, h('button.' + (perigo ? 'perigo' : 'primario'), { type: 'button', onclick: () => fim(true) }, ok)))); this.elModal.hidden = false; this.modalEsc = () => fim(false); n.focus(); }); }

  // ---------- peças ----------
  field(label, input, dica) { input.id ||= 'f' + Math.random().toString(36).slice(2); return h('div.campo', h('label', { htmlFor: input.id }, label), input, dica && h('small', dica)); }
  swatches(cores, sel, fn, nome) { return h('div.cores', { 'data-nav': 'h', role: 'group', 'aria-label': nome }, cores.map((c, i) => h('button.cor', { type: 'button', style: `--c:${c}`, 'data-k': `cor:${nome}:${i}`, 'aria-pressed': String(i === sel || c === sel), 'aria-label': `${nome} ${COR_NOME[c] || i + 1}`, onclick: () => fn(c, i) }))); }
  charEditor(ch, mudou) {
    const box = h('div.criador'), draw = () => {
      const f = document.activeElement?.dataset?.k; box.replaceChildren(...Object.keys(TIPOS).filter(k => CHARACTER[k]).map(k => {
        const v = CHARACTER[k], t = TIPOS[k], set = i => { ch[k] = i; draw(); mudou(ch); };
        if (typeof t === 'string') return h('div.linha', h('span.rot', t), this.swatches(v, ch[k] || 0, (_, i) => set(i), t));
        const n = v.length, i = ch[k] || 0, step = d => set((i + d + n) % n);
        return h('div.linha', h('span.rot', t[0]), h('div.passo', h('button', { type: 'button', 'data-k': k + '-', 'aria-label': t[0] + ' anterior', onclick: () => step(-1) }, '‹'), h('output', t[i + 1]), h('button', { type: 'button', 'data-k': k + '+', 'aria-label': t[0] + ' seguinte', onclick: () => step(1) }, '›')));
      })); if (f) box.querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus();
    }; draw(); return box;
  }
  bars(s, cur) {
    const L = [['Potência', 'hp', ' cv', 770], ['Torque', 'torque', ' Nm', 3700], ['Carga máxima', 'maxTon', ' t', 60], ['Autonomia', t => t.tank * t.kmL, ' km', 2700]];
    return h('dl.ficha', L.map(([n, k, u, m]) => { const g = typeof k === 'string' ? t => t[k] : k, v = g(s), c = cur && g(cur), d = c != null ? v - c : 0; return [h('dt', n), h('dd', h('span.barra', h('i', { style: `width:${cl01(v / m) * 100}%` }), cur && h('b', { style: `left:${cl01(c / m) * 100}%` })), h('span.val', num(v) + u), cur && h('em', { 'data-s': Math.sign(d) }, d ? (d > 0 ? '+' : '-') + num(Math.abs(d)) : 'igual'))]; }), h('dt', 'Carga segurada'), h('dd.solto', 'até ' + brl(s.maxValue)), h('dt', 'Câmbio e tração'), h('dd.solto', `${s.gears} marchas, ${s.axles === 2 ? '4x2' : '6x2'}`));
  }
  side(cls, titulo, ...k) { return h('div.lado.' + cls, h('section.placa', titulo && h('h1', titulo), ...k)); }

  // ---------- telas ----------
  t_login() {
    let modo = this.st.criar ? 'criar' : 'entrar'; const last = localStorage.getItem('rb.user') || '';
    const u = h('input', { type: 'text', maxLength: 20, autocomplete: 'username', spellcheck: false, value: last }), p = h('input', { type: 'password', inputMode: 'numeric', maxLength: 6, autocomplete: 'current-password' }), p2 = h('input', { type: 'password', inputMode: 'numeric', maxLength: 6 }), lem = h('input', { type: 'checkbox', checked: true }), err = h('p.erro', { role: 'alert' });
    const go = h('button.primario.largo', { type: 'submit' }), c2 = this.field('Repita o PIN', p2), tabs = ['entrar', 'criar'].map(m => h('button', { type: 'button', role: 'tab', onclick: () => { modo = m; upd(); u.focus(); } }, m === 'entrar' ? 'Entrar' : 'Criar conta'));
    const upd = () => { tabs.forEach((t, i) => t.setAttribute('aria-selected', String((i ? 'criar' : 'entrar') === modo))); c2.hidden = modo !== 'criar'; go.textContent = modo === 'criar' ? 'Criar conta' : 'Entrar'; err.textContent = ''; };
    for (const x of [p, p2]) x.addEventListener('input', () => x.value = x.value.replace(/\D/g, ''));
    const form = h('form', { noValidate: true, onsubmit: async e => {
      e.preventDefault(); if (go.dataset.busy) return; const n = u.value.trim(); if (n.length < 3) { err.textContent = 'O usuário precisa de pelo menos 3 letras.'; return u.focus(); } if (!/^\d{4,6}$/.test(p.value)) { err.textContent = 'O PIN tem de 4 a 6 números.'; return p.focus(); } if (modo === 'criar' && p.value !== p2.value) { err.textContent = 'Os dois PINs estão diferentes.'; return p2.focus(); }
      go.dataset.busy = 1; go.setAttribute('aria-busy', 'true'); err.textContent = ''; try { await (modo === 'criar' ? this.api.register(n, p.value) : this.api.login(n, p.value)); lem.checked ? localStorage.setItem('rb.user', n) : localStorage.removeItem('rb.user'); if (this.screen === 'login') this.show('menu'); } catch (x) { err.textContent = x.message || 'Não deu para entrar.'; p.focus(); p.select(); } finally { delete go.dataset.busy; go.removeAttribute('aria-busy'); }
    } }, this.field('Usuário', u), this.field('PIN', p, 'De 4 a 6 números'), c2, h('label.marcar', lem, 'Lembrar meu usuário'), err, go);
    upd(); (last ? p : u).dataset.auto = 1;
    return h('div.lado.entrada', marca(), h('section.placa', h('div.abas', { role: 'tablist', 'data-nav': 'h' }, tabs), form, this.api.accountNote && h('p.nota', this.api.accountNote)));
  }
  async t_menu() {
    const saves = await this.get('saves') || [], I = [];
    const it = (t, fn, sub) => I.push(this.btn(t, fn, 'item', sub ? { title: sub } : {}));
    if (saves.length) it('Continuar', () => saves.length === 1 ? this.api.loadCareer(saves[0].id) : this.show('carreiras'));
    it('Novo jogo', () => { this.st.novo = null; return this.show('novo', { coop: false }); }); it('Multiplayer', () => this.show('multiplayer')); it('Opções', () => this.show('opcoes', { volta: 'menu' })); it('Controles', () => this.show('controles', { volta: 'menu' }));
    it('Sair da conta', async () => { await this.api.logout?.(); return this.show('login'); }); I[0].dataset.auto = 1; const s = saves[0];
    return h('div.lado.entrada.menu', marca(), h('nav', { 'data-nav': 'v', 'aria-label': 'Menu principal' }, I), s && h('p.ultimo', 'Última viagem: ', h('b', nome(s.company) || s.name), s.city ? `, em ${cidade(s.city)}` : '', s.money != null ? `, ${brl(s.money)} em caixa` : ''), h('div.lameiro', FRASES[(this.st.fr ??= Math.floor(Math.random() * FRASES.length))]));
  }
  saveRow(s, acao, fn) { const sp = specOf(s.truck?.spec || s.truckId || s.truck); return h('li.save', sp?.id ? truckSvg(sp, s.color || s.truck?.color || sp.colors[0]) : null, h('div', h('b', nome(s.company) || s.name), h('small', [s.name || s.character?.name, s.level && 'nível ' + s.level, s.city && cidade(s.city), s.money != null && brl(s.money)].filter(Boolean).join(', ')), s.online && h('small.tag', 'Multiplayer')), h('div.acoes', this.btn(acao, () => fn(s.id), 'primario', { 'data-k': 's' + s.id }), this.api.deleteSave && this.btn('Apagar', async () => { if (await this.ask('Apagar carreira', `A empresa ${nome(s.company) || s.name} e os caminhões dela somem de vez.`, 'Apagar', true)) { await this.api.deleteSave(s.id); return this.refresh(); } }, 'fino', { 'data-k': 'd' + s.id }))); }
  async t_carreiras() { this.onesc = () => this.show('menu'); const L = await this.get('saves') || []; return this.side('medio', 'Continuar carreira', h('ul.lista', { 'data-sc': 'l' }, L.map(s => this.saveRow(s, 'Jogar', id => this.api.loadCareer(id)))), h('div.rodape', this.btn('Voltar', () => this.show('menu')))); }
  t_novo(d) {
    const n = this.st.novo ||= { p: 0, coop: !!d.coop, char: { name: '', skin: 1, hair: 0, hairColor: 0, beard: 0, hat: 0, shirt: 1, pants: 0, body: 0 }, company: { name: '', color: CORES[0], hq: 'sp', motto: '' }, truck: TRUCKS.find(t => t.price <= START_MONEY).id, cor: 0 };
    const passos = ['Motorista', 'Empresa', 'Caminhão'], volta = () => { if (n.p) { n.p--; return this.show('novo'); } return this.show(n.coop ? 'multiplayer' : 'menu'); }; this.onesc = volta; let corpo, prox;
    const vai = this.btn(n.p < 2 ? 'Continuar' : 'Assinar e começar', () => prox(), 'primario');
    if (n.p === 0) {
      const i = h('input', { type: 'text', maxLength: 18, value: n.char.name, placeholder: 'Ex.: Tião', oninput: e => n.char.name = e.target.value, 'data-auto': 1 });
      corpo = [this.field('Nome do motorista', i), this.charEditor(n.char, c => this.pv('previewCharacter', c))]; prox = () => { if (n.char.name.trim().length < 2) { i.focus(); throw Error('Dê um nome ao motorista.'); } n.p = 1; return this.show('novo'); }; this.pv('previewCharacter', n.char);
    } else if (n.p === 1) {
      const c = n.company, logo = h('div.logo-emp'), upd = () => { logo.style.setProperty('--c', c.color); logo.replaceChildren(h('b', c.name || 'Sua transportadora'), h('span', c.motto || cidadeUf(c.hq))); };
      const i = h('input', { type: 'text', maxLength: 24, value: c.name, placeholder: 'Ex.: Transportes Boa Vista', oninput: e => { c.name = e.target.value; upd(); }, 'data-auto': 1 }), cores = h('div'), dc = () => cores.replaceChildren(this.swatches(CORES, c.color, x => { c.color = x; upd(); dc(); }, 'Cor'));
      dc(); upd(); corpo = [logo, this.field('Nome da empresa', i), h('div.campo', h('span.rot', 'Cor da frota'), cores), this.field('Cidade-sede', h('select', { onchange: e => { c.hq = e.target.value; upd(); } }, CITIES.filter(q => !['ARG', 'CHI'].includes(q.uf)).map(q => h('option', { value: q.id, selected: q.id === c.hq }, `${q.name}, ${q.uf}`))), 'Seu primeiro frete sai daqui.'), this.field('Lema (opcional)', h('input', { type: 'text', maxLength: 40, value: c.motto, oninput: e => { c.motto = e.target.value; upd(); } }))];
      prox = () => { if (c.name.trim().length < 3) { i.focus(); throw Error('Dê um nome à empresa.'); } n.p = 2; return this.show('novo'); };
    } else {
      const s = SPEC[n.truck], L = [...TRUCKS].sort((a, b) => a.price - b.price), tem = s.price <= START_MONEY; this.pv('previewTruck', s.id, s.colors[n.cor]);
      corpo = [h('p.saldo', 'Você começa com ', h('b', brl(START_MONEY)), tem ? `. Sobram ${brl(START_MONEY - s.price)} para diesel e pedágio.` : '.'),
      h('ul.pilha', { 'data-nav': 'v', 'data-sc': 'p' }, L.map(t => h('li', h('button.opcao', { type: 'button', 'data-k': t.id, 'aria-pressed': String(t.id === n.truck), 'data-auto': t.id === n.truck || null, 'data-trava': t.price > START_MONEY || null, onclick: () => { n.truck = t.id; n.cor = 0; this.show('novo'); } }, truckSvg(t, t.id === n.truck ? t.colors[n.cor] : t.colors[0]), h('span', h('b', full(t)), h('small', `${t.year}${t.used ? ', usado' : ', zero km'}, ${t.hp} cv`)), h('span.preco', brl(t.price), t.price > START_MONEY && h('small', 'Faltam ' + brl(t.price - START_MONEY))))))),
      h('div.linha', h('span.rot', 'Cor'), this.swatches(s.colors, n.cor, (_, i) => { n.cor = i; this.show('novo'); }, 'Pintura')), this.bars(s)];
      vai.disabled = !tem; prox = () => this.api.createCareer({ character: { ...n.char, name: n.char.name.trim() }, company: { ...n.company, name: n.company.name.trim(), motto: n.company.motto.trim() }, truckId: s.id, color: s.colors[n.cor], coop: n.coop });
    }
    return this.side('medio.novo', n.coop ? 'Nova carreira multiplayer' : 'Nova carreira', h('ol.passos', passos.map((t, i) => h('li', { 'aria-current': i === n.p ? 'step' : null, 'data-feito': i < n.p || null }, t))), h('form.rolar', { 'data-sc': 'f', onsubmit: e => { e.preventDefault(); if (!vai.disabled) vai.click(); } }, corpo, h('input', { type: 'submit', hidden: true })), h('div.rodape', this.btn('Voltar', volta), vai));
  }
  async t_multiplayer() {
    this.onesc = () => this.show('menu'); const [r, sv, co] = await Promise.all([this.get('room'), this.get('saves'), this.get('coopCompanies')]), room = r || { state: 'indisponivel', peers: [] }, ok = room.state === 'ok', mine = (sv || []).filter(s => s.online), peers = room.peers || [];
    return this.side('largo', 'Multiplayer', h('div.sala', { 'data-estado': room.state }, h('b', { ok: 'Sala aberta', conectando: 'Conectando à sala...', indisponivel: 'Sala indisponível' }[room.state] || room.state), h('span', ok ? peers.length ? `${peers.length} ${peers.length > 1 ? 'parceiros' : 'parceiro'} na estrada` : 'Só você por enquanto' : room.state === 'conectando' ? 'Leva alguns segundos' : 'Dá para jogar sozinho normalmente')),
      h('div.duas.rolar', { 'data-sc': 'm' }, h('div', h('h2', 'Suas carreiras'), mine.length ? h('ul.lista', mine.map(s => this.saveRow(s, 'Entrar', id => this.api.playOnline(id)))) : h('p.vazio', 'Você ainda não tem carreira de multiplayer. Ela começa separada da carreira solo.'), this.btn('Criar carreira de multiplayer', () => { this.st.novo = null; return this.show('novo', { coop: true }); }, mine.length ? '' : 'primario', { 'data-auto': 1 }),
        h('h2', 'Sociedade'), h('p.nota', 'Entre na empresa do parceiro para dividir caixa, frota e lucro.'), (co || []).length ? h('ul.lista', co.map(c => h('li.save', h('div', h('b', c.name), h('small', [c.hq && cidade(c.hq), (c.members || []).map(nome).join(' e ')].filter(Boolean).join(', '))), this.btn('Virar sócio', async () => { await this.api.joinCoop(c.id); this.toast(`Agora você é sócio da ${c.name}.`, 'ok'); return this.refresh(); }, '', { 'data-k': 'c' + c.id })))) : h('p.vazio', 'Nenhuma empresa aberta a sócios agora.')),
        h('div', h('h2', 'Na sala'), peers.length ? h('ul.lista', peers.map(p => h('li.par', h('b', p.name), h('small', [p.company, full(specOf(p.truck)) || p.truck, p.city && cidade(p.city)].filter(x => typeof x === 'string' && x).join(', '))))) : h('p.vazio', 'Ninguém na sala ainda.'), h('h2', 'Chamar o parceiro'), h('p.convite', this.api.inviteHelp || 'Mande o endereço desta página. Ele cria a própria conta e entra em Multiplayer.'))),
      h('div.rodape', this.btn('Voltar', () => this.show('menu'))));
  }
  // ---------- escritório ----------
  async t_escritorio(d) {
    const st = this.st.esc ||= { aba: 'fretes' }; if (d.aba) { st.aba = d.aba; delete d.aba; } const c = await this.get('career') || {}, ts = await this.get('trucks') || [], at = ts.find(t => t.active) || ts[0], sp = specOf(at?.spec); this.c = c; this.at = at;
    const abas = { fretes: 'Fretes', garagem: 'Garagem', concessionaria: 'Concessionária', mapa: 'Mapa', equipe: 'Equipe', empresa: 'Empresa', progresso: 'Progresso', motorista: 'Motorista' };
    if (at && !['concessionaria', 'motorista'].includes(st.aba)) this.pv('previewTruck', sp.id, at.color); const corpo = await this['e_' + st.aba](c, ts, at, sp);
    this.onesc = () => { if (st.aba !== 'fretes') { st.aba = 'fretes'; this.show('escritorio'); } else this.sair(); };
    const el = h('div.escritorio', { 'data-aba': st.aba }, h('header', { style: `--c:${c.company?.color || CORES[0]}` },
      h('div.quem', h('b', c.company?.name || c.name), h('small', `${cidadeUf(c.city)}, dia ${c.day ?? 1}, ${hora(c.hour)}`)), h('div.est', h('small', 'Caixa'), h('b.din', brl(c.money))),
      h('div.est', h('small', `Nível ${c.level ?? 1}`), h('span.barra', { title: `${num(c.xp)} de ${num(c.xpNext)} XP` }, h('i', { style: `width:${cl01(c.xp / c.xpNext) * 100}%` }))), h('div.est', h('small', 'Reputação'), h('b', Math.round(c.rep || 0) + '%')),
      h('div.est.cam', h('small', 'Caminhão'), h('b', sp ? full(sp) : 'Nenhum')), h('div.acoes', this.btn('Rodar livre', () => this.api.freeRoam()), this.btn('Sair', () => this.sair(), 'fino'))),
      h('nav.abas', { role: 'tablist', 'data-nav': 'h' }, Object.entries(abas).map(([k, t]) => h('button', { type: 'button', role: 'tab', 'data-k': 'aba' + k, 'aria-selected': String(k === st.aba), 'data-auto': k === st.aba || null, onclick: () => { st.aba = k; this.show('escritorio'); } }, t))), corpo);
    el.aftermount = () => corpo.aftermount?.(); return el;
  }
  async sair() { if (await this.ask('Sair ao menu', 'A carreira fica salva neste ponto.', 'Sair')) await this.run(() => this.api.toMenu()); }
  async e_fretes() {
    const st = this.st.fr2 ||= { ord: 'pay', dir: -1, ok: true, tipo: '' }, all = await this.get('jobs') || [];
    if (st.ok && !st.mexeu && !all.some(j => j.ok)) st.ok = false;
    const tipos = [...new Set(all.map(j => j.trailer?.name).filter(Boolean))].sort(), get = { cargo: j => j.cargo.name, to: j => cidade(j.to), km: j => j.km, ton: j => j.ton, value: j => j.value, hours: j => j.hours, pay: j => j.pay };
    const L = all.filter(j => (!st.ok || j.ok) && (!st.tipo || j.trailer?.name === st.tipo)).sort((a, b) => { const x = get[st.ord](a), y = get[st.ord](b); return (b.ok - a.ok) || (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.dir; });
    let sel = L.find(j => j.id === st.sel) || L[0]; const det = h('aside.detalhe'), upd = () => this.show('escritorio');
    const th = (k, t, c) => h('th' + (c ? '.n' : ''), { 'aria-sort': st.ord === k ? st.dir > 0 ? 'ascending' : 'descending' : 'none' }, h('button', { type: 'button', 'data-k': 'th' + k, onclick: () => { if (st.ord === k) st.dir *= -1; else { st.ord = k; st.dir = ['pay', 'value', 'ton'].includes(k) ? -1 : 1; } upd(); } }, t));
    const rows = L.map(j => { const r = h('tr', { tabIndex: 0, 'data-k': 'j' + j.id, 'data-trava': !j.ok || null, 'aria-selected': String(j === sel), onclick: () => { sel = j; st.sel = j.id; rows.forEach(x => x.setAttribute('aria-selected', String(x === r))); this.job(det, j); }, ondblclick: () => j.ok && this.run(() => this.api.acceptJob(j.id)) }, h('td', h('b', j.cargo.name, j.tag && h('span.etiq.' + j.tag, TAG[j.tag])), h('small', j.ok ? j.trailer?.name : j.why)), h('td', h('b', cidade(j.to)), h('small', j.dest || j.company)), h('td.n', num(j.km) + ' km'), h('td.n', N1.format(j.ton) + ' t'), h('td.n', brl(j.value)), h('td.n', hrs(j.hours)), h('td.n.paga', brl(j.pay))); return r; });
    const el = h('div.fretes', h('section.placa.quadro', h('div.filtros', h('p', all.length ? `Saindo de ${cidade(all[0].from)}` : 'Quadro de fretes'), h('label.marcar', h('input', { type: 'checkbox', checked: st.ok, 'data-k': 'ok', onchange: e => { st.ok = e.target.checked; st.mexeu = 1; upd(); } }), 'Só o que meu caminhão leva'), h('select', { 'aria-label': 'Tipo de carreta', onchange: e => { st.tipo = e.target.value; e.target.blur(); upd(); } }, h('option', { value: '' }, 'Todas as carretas'), tipos.map(t => h('option', { value: t, selected: t === st.tipo }, t)))),
      h('div.rolar', { 'data-sc': 't' }, L.length ? h('table', h('thead', h('tr', th('cargo', 'Carga'), th('to', 'Destino'), th('km', 'Distância', 1), th('ton', 'Peso', 1), th('value', 'Valor da carga', 1), th('hours', 'Prazo', 1), th('pay', 'Frete', 1))), h('tbody', { 'data-nav': 'v' }, rows)) : h('p.vazio', all.length ? 'Nenhum frete com esse filtro. Desmarque a opção acima para ver o quadro inteiro.' : 'Sem fretes nesta cidade agora. Rode até a próxima ou volte mais tarde.'))), det);
    el.aftermount = () => this.job(det, sel); return el;
  }
  async job(det, j) {
    if (!j) { det.replaceChildren(h('p.vazio', 'Escolha um frete para ver a rota.')); return; } const cv = h('canvas.mini', { role: 'img', 'aria-label': `Rota de ${cidade(j.from)} a ${cidade(j.to)}` }), ac = this.btn('Aceitar frete', () => this.api.acceptJob(j.id), 'primario largo'); ac.disabled = !j.ok;
    det.replaceChildren(cv, h('div.rota', h('span', h('b', cidade(j.from)), h('small', j.company)), h('i'), h('span', h('b', cidade(j.to)), h('small', j.dest))), h('dl.pares', j.tag ? par('Condição', j.tag === 'urgente' ? 'Urgente: prazo curto, paga mais' : 'Frágil: avaria pesa mais, paga mais') : null, par('Carga', `${j.cargo.name}, ${N1.format(j.ton)} t`), par('Carreta', j.trailer?.name), par('Valor segurado', brl(j.value)), par('Prazo', `${hrs(j.hours)} para ${num(j.km)} km`), par('Por km', 'R$ ' + (j.pay / (j.km || 1)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))), h('p.total', h('span', 'Frete'), h('b', brl(j.pay))), j.ok ? '' : h('p.motivo', j.why, j.truckNeeded && h('small', 'Serve a partir de: ' + (full(specOf(j.truckNeeded)) || j.truckNeeded))), ac);
    const r = await this.get('route', j.from, j.to), net = this.api.net; if (!r || !this.map || !cv.isConnected) return; const pts = [net.city[j.from], net.city[j.to]]; for (const l of r.legs) for (let i = 0; i < l.e.n; i += 40) pts.push({ x: l.e.x[i], z: l.e.z[i] });
    const go = () => { const k = this.escala; this.map.draw(cv, this.map.fit(cv.clientWidth / k, cv.clientHeight / k, pts, 38), { k, routeEdges: r.legs.map(l => l.e), labels: true, hot: [j.from, j.to], onlyHot: true }); }; go(); this.onresize = go;
  }
  async e_garagem(c, ts, at) {
    const st = this.st.gar ||= {}, t = ts.find(x => x.uid === st.uid) || at; if (!t) return h('div.lado.medio.solo', h('section.placa', h('p.vazio', 'A garagem está vazia. Passe na concessionária.'))); const s = specOf(t.spec); this.pv('previewTruck', s.id, t.color);
    const [rc, sp, up] = await Promise.all([this.get('repairCost', t.uid), this.get('sellPrice', t.uid), this.get('upgrades', t.uid)]), a = this.api, re = fn => async () => { await fn(); return this.refresh(); };
    return h('div.lado.medio.solo', h('section.placa.rolar', { 'data-sc': 'g' }, ts.length > 1 && h('ul.pilha.curta', { 'data-nav': 'v' }, ts.map(x => { const q = specOf(x.spec); return h('li', h('button.opcao', { type: 'button', 'data-k': 'u' + x.uid, 'aria-pressed': String(x === t), onclick: () => { st.uid = x.uid; this.show('escritorio'); } }, truckSvg(q, x.color), h('span', h('b', full(q)), h('small', x.active ? 'Em uso' : num(x.km) + ' km rodados')))); })),
      h('div.cab', h('h1', full(s)), h('small', `${s.year}, ${num(t.km)} km rodados${t.active ? ', em uso' : ''}`)), !t.active && this.btn('Usar este caminhão', re(() => a.selectTruck(t.uid)), 'primario largo'),
      h('div.estado', h('span', 'Conservação'), h('span.barra', { 'data-n': t.damage > .5 ? 'ruim' : t.damage > .2 ? 'medio' : 'bom' }, h('i', { style: `width:${(1 - cl01(t.damage)) * 100}%` })), h('b', pct(1 - cl01(t.damage))), this.btn(t.damage > .005 ? 'Consertar, ' + brl(rc) : 'Em ordem', re(() => a.repair(t.uid)), '', { disabled: !(t.damage > .005), 'data-k': 'rep' }), h('span', 'Diesel'), h('span.barra', { 'data-n': t.fuel < .15 ? 'ruim' : '' }, h('i', { style: `width:${cl01(t.fuel) * 100}%` })), h('b', num(t.fuel * s.tank) + ' L'), this.btn(t.fuel < .99 ? 'Encher o tanque' : 'Tanque cheio', re(() => a.refuel(t.uid)), '', { disabled: !(t.fuel < .99), 'data-k': 'abs' })),
      h('h2', 'Pintura'), h('div.linha', h('span.rot', a.paintCost != null ? brl(typeof a.paintCost === 'function' ? a.paintCost(t.uid) : a.paintCost) : 'Cor'), this.swatches([...new Set([...s.colors, ...CORES])].slice(0, 8), t.color, async x => { if (x !== t.color && await this.run(() => a.paint(t.uid, x))) this.show('escritorio'); }, 'Pintura')),
      h('h2', 'Oficina'), h('ul.oficina', (up || []).map(u => h('li', h('div', h('b', u.name), h('small', u.desc)), u.owned ? h('span.tem', 'Instalado') : this.btn(brl(u.price), re(() => a.buyUpgrade(t.uid, u.id)), '', { disabled: u.price > c.money, 'data-k': 'up' + u.id, 'aria-label': `Comprar ${u.name} por ${brl(u.price)}` })))),
      h('div.vender', h('small', ts.length > 1 ? 'Valor de revenda hoje' : 'Você precisa ficar com pelo menos um caminhão.'), this.btn('Vender por ' + brl(sp), async () => { if (await this.ask('Vender caminhão', `O ${full(s)} sai da frota e entram ${brl(sp)} no caixa.`, 'Vender', true)) { await a.sellTruck(t.uid); st.uid = null; return this.refresh(); } }, 'fino', { disabled: ts.length < 2 }))));
  }
  e_concessionaria(c, ts, at, cur) {
    const st = this.st.con ||= { brand: cur?.brand || 'mercedes', cor: 0 }, L = TRUCKS.filter(t => t.brand === st.brand), s = L.find(t => t.id === st.id) || L[0], cor = s.colors[st.cor] || s.colors[0], re = () => this.show('escritorio'), falta = s.price - c.money; this.pv('previewTruck', s.id, cor); const comp = this.btn(falta > 0 ? 'Faltam ' + brl(falta) : 'Comprar por ' + brl(s.price), async () => { if (!await this.ask('Fechar negócio', `${full(s)} por ${brl(s.price)}. Sobram ${brl(-falta)} no caixa.`, 'Comprar')) return; await this.api.buyTruck(s.id, cor); this.toast(`${full(s)} na garagem.`, 'ok'); this.st.gar = {}; this.st.esc.aba = 'garagem'; return re(); }, 'primario largo', { 'data-k': 'comprar' }); comp.disabled = falta > 0;
    return h('div.lado.conc.solo', h('nav.marcas.placa', { 'data-nav': 'v', 'aria-label': 'Marcas' }, Object.entries(BRANDS).map(([k, b]) => h('button', { type: 'button', style: `--c:${b.accent}`, 'data-k': 'm' + k, 'aria-pressed': String(k === st.brand), onclick: () => { st.brand = k; st.id = null; st.cor = 0; re(); } }, b.name))),
      h('section.placa.rolar', { 'data-sc': 'c' }, h('h1', BRANDS[st.brand].name), h('ul.pilha.curta', { 'data-nav': 'v' }, L.map(t => h('li', h('button.opcao', { type: 'button', 'data-k': t.id, 'aria-pressed': String(t === s), onclick: () => { st.id = t.id; st.cor = 0; re(); } }, truckSvg(t, t === s ? cor : t.colors[0]), h('span', h('b', t.name), h('small', `${t.year}, ${t.used ? 'usado' : 'zero km'}`)), h('span.preco', brl(t.price)))))),
        h('div.linha', h('span.rot', 'Cor'), this.swatches(s.colors, cor, (_, i) => { st.cor = i; re(); }, 'Pintura')), this.bars(s, cur), cur && h('p.nota', `Comparado com o seu ${full(cur)}. O traço branco marca o atual.`), comp));
  }
  async e_mapa(c) {
    const cv = h('canvas', { tabIndex: 0, 'data-k': 'mapa', 'aria-label': 'Mapa: arraste para mover, roda do mouse ou + e - para zoom' }), el = h('section.placa.mapa', cv, h('div.zoom', h('button', { type: 'button', 'aria-label': 'Aproximar', onclick: () => z(1.4) }, '+'), h('button', { type: 'button', 'aria-label': 'Afastar', onclick: () => z(1 / 1.4) }, '−')), h('ul.legenda', h('li', h('i.dupla'), 'Pista dupla'), h('li', h('i.simples'), 'Pista simples'), Object.entries(FAC).map(([k, f]) => h('li', h('b', { style: `background:${f[1]};color:${f[2]}` }, f[0]), FAC_NOME[k]))));
    const M = this.map; let v = this.st.map; const me = this.api.net?.city?.[c.city], go = () => { if (!M || !cv.isConnected) return; v ||= this.st.map = M.fit(cv.clientWidth, cv.clientHeight, this.api.net.cities, 50); M.draw(cv, v, { labels: true, facil: true, paises: true, hot: me ? [c.city] : null, peers: (this.api.room?.()?.peers || []).map(p => p.x == null && this.api.net.city[p.city] ? { ...p, x: this.api.net.city[p.city].x, z: this.api.net.city[p.city].z } : p) }); };
    const z = (f, px = cv.clientWidth / 2, py = cv.clientHeight / 2) => { if (!v) return; const s = Math.max(.004, Math.min(.5, v.s * f)), ax = px - cv.clientWidth / 2, ay = py - cv.clientHeight / 2; v.x += ax / v.s - ax / s; v.z += ay / v.s - ay / s; v.s = s; go(); }; let dr;
    cv.addEventListener('pointerdown', e => { dr = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!dr) return; v.x -= (e.clientX - dr[0]) / v.s; v.z -= (e.clientY - dr[1]) / v.s; dr = [e.clientX, e.clientY]; go(); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => dr = null); cv.addEventListener('wheel', e => { e.preventDefault(); z(Math.exp(-e.deltaY * .0014), e.offsetX, e.offsetY); }, { passive: false });
    this.mapKey ||= addEventListener('keyup', e => { if (document.activeElement?.dataset?.k !== 'mapa') return; const q = { '+': 1.3, '=': 1.3, '-': 1 / 1.3 }[e.key]; if (q) return this.mz?.(q); const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) this.mv?.(m[0], m[1]); }) || 1; this.mz = z; this.mv = (a, b) => { v.x += a * 80 / v.s; v.z += b * 80 / v.s; go(); };
    el.aftermount = () => { go(); this.onresize = go; document.fonts?.ready.then(go); }; return el;
  }
  async e_empresa(c) {
    const [H, ln] = await Promise.all([this.get('history'), this.get('loan')]), co = c.company || {}, nm = h('input', { type: 'text', maxLength: 24, value: co.name || '' }), loan = ln || { debt: 0, limit: 0 }, val = h('input', { type: 'number', min: 1000, step: 1000, value: Math.max(0, Math.min(20000, loan.debt || loan.limit || 0)) }), re = (fn, m) => async () => { const v = Math.floor(+val.value); if (!(v > 0)) throw Error('Digite um valor maior que zero.'); await fn(v); this.toast(m, 'ok'); val.blur(); return this.refresh(); };
    return h('div.empresa', h('section.placa.rolar', { 'data-sc': 'e' }, h('div.logo-emp', { style: `--c:${co.color || CORES[0]}` }, h('b', co.name), h('span', co.motto || cidadeUf(co.hq))), h('div.junto', this.field('Nome da empresa', nm), this.btn('Renomear', async () => { const v = nm.value.trim(); if (v.length < 3) throw Error('O nome precisa de pelo menos 3 letras.'); await this.api.renameCompany(v); this.toast('Nome trocado na porta de toda a frota.', 'ok'); return this.refresh(); })),
      h('h2', 'Sócios'), h('ul.socios', (co.members?.length ? co.members : [c.character?.name || c.name]).map(m => h('li', nome(m)))), h('h2', 'Empréstimo'), h('dl.pares', par('Dívida', brl(loan.debt)), par('Limite disponível', brl(loan.limit))), h('div.junto', this.field('Valor em reais', val), this.btn('Pegar', re(v => this.api.takeLoan(v), 'Dinheiro na conta.'), '', { disabled: !(loan.limit > 0) }), this.btn('Pagar', re(v => this.api.payLoan(v), 'Parcela paga.'), '', { disabled: !(loan.debt > 0) }))),
      h('section.placa', h('h1', 'Livro-caixa'), h('div.rolar', { 'data-sc': 'h' }, (H || []).length ? h('table.caixa', h('tbody', H.map(x => h('tr', h('td', 'Dia ' + x.day), h('td', x.text), h('td.n', { 'data-s': Math.sign(x.amount) }, (x.amount > 0 ? '+ ' : '') + brl(x.amount)))))) : h('p.vazio', 'Nenhum lançamento ainda. O primeiro frete aparece aqui.'))));
  }
  async e_equipe(c) {
    const T = await this.get('team'), a = this.api, re = (fn, m) => async () => { await fn(); if (m) this.toast(m, 'ok'); return this.refresh(); }, pts = n => h('span.pontos', { 'aria-label': `Experiência ${n} de 5` }, '●'.repeat(n) + '○'.repeat(5 - n)), cid = h('select', { 'aria-label': 'Cidade da nova garagem' }, T.free.map(x => h('option', { value: x.id }, x.name)));
    const vaga = T.staff.length < T.slots, linha = s => { const sel = h('select', { 'aria-label': 'Caminhão de ' + s.name, 'data-k': 'cam' + s.id, onchange: e => this.run(async () => { await a.assign(s.id, e.target.value || null); return this.refresh(); }) }, h('option', { value: '' }, 'Sem caminhão'), T.trucks.filter(t => !t.driver || t.driver === s.id).map(t => h('option', { value: t.uid, selected: t.uid === s.truck }, `${t.name}, ${t.plate}`))), t = T.trucks.find(x => x.uid === s.truck); return h('li.alta', h('div', h('b', s.name), ' ', pts(s.skill), h('small', !t ? 'Parado. Entregue um caminhão reserva' : t.damage >= .6 ? 'Caminhão quebrado. Conserte na Garagem' : s.last == null ? 'Começa a render na virada do dia' : `Último dia: ${brl(s.last)}. Total: ${brl(s.total)}`)), h('div.acoes', sel, this.btn('Dispensar', async () => { if (await this.ask('Dispensar funcionário', `${s.name} sai da empresa e o caminhão volta para a garagem.`, 'Dispensar', true)) return re(() => a.dismiss(s.id))(); }, 'fino', { 'data-k': 'dem' + s.id }))); };
    return h('div.empresa', h('section.placa.rolar', { 'data-sc': 'q1' }, h('h1', 'Sua equipe'), h('p', `${T.staff.length} de ${T.slots} vagas ocupadas`), T.staff.length ? h('ul.gente', T.staff.map(linha)) : h('p.vazio', 'Contrate alguém e entregue um caminhão reserva. Todo dia do jogo a pessoa roda e traz dinheiro.'), h('h2', 'Garagens'), h('p', T.garages.join(', ')), h('p.nota', `Cada garagem dá 2 vagas. Uma nova custa ${brl(T.garagePrice)}.`), T.free.length ? h('div.junto', this.field('Cidade', cid), this.btn('Comprar garagem', async () => { const n = cid.selectedOptions[0].textContent; if (await this.ask('Comprar garagem', `Garagem em ${n} por ${brl(T.garagePrice)}.`, 'Comprar')) return re(() => a.buyGarage(cid.value), 'Garagem aberta.')(); }, '', { disabled: c.money < T.garagePrice })) : ''),
      h('section.placa.rolar', { 'data-sc': 'q2' }, h('h1', 'Procurando trabalho'), h('p.nota', vaga ? 'A lista muda todo dia.' : 'Sem vaga. Compre outra garagem para contratar.'), h('ul.gente', T.candidates.map(s => h('li', h('div', h('b', s.name), ' ', pts(s.skill), h('small', `Salário de ${brl(s.salary)} por dia`)), this.btn('Contratar, ' + brl(s.price), re(() => a.hire(s.id), s.name + ' entrou para a equipe.'), '', { disabled: !vaga || c.money < s.price, 'data-k': 'ct' + s.id }))))));
  }
  async e_progresso(c) {
    const P = await this.get('progress'), a = this.api, cans = Math.min(1, P.awake), re = (fn, m) => async () => { await fn(); this.toast(m, 'ok'); return this.refresh(); };
    return h('div.empresa', h('section.placa.rolar', { 'data-sc': 'p1' }, h('h1', 'Habilidades'), h('p', P.points ? `Você tem ${P.points} ${P.points > 1 ? 'pontos' : 'ponto'} para usar` : `Nível ${c.level}. Cada nível dá 1 ponto.`), h('ul.gente', P.skills.map(s => h('li', h('div', h('b', s.name), ' ', h('span.pontos', { 'aria-label': `${s.lv} de ${P.max}` }, '●'.repeat(s.lv) + '○'.repeat(P.max - s.lv)), h('small', s.desc)), this.btn('Aprender', re(() => a.learn(s.id), s.name + ' melhorou.'), '', { disabled: !P.points || s.lv >= P.max, 'data-k': 'sk' + s.id, 'aria-label': 'Aprender ' + s.name })))), h('h2', 'Descanso'), h('div.estado', h('span', 'Disposição'), h('span.barra', { 'data-n': cans > .8 ? 'ruim' : cans > .5 ? 'medio' : 'bom' }, h('i', { style: `width:${(1 - cans) * 100}%` })), h('b', pct(1 - cans)), this.btn('Dormir 8 horas', re(() => a.sleep(), 'Descansado.'), '', { disabled: cans < .05, 'data-k': 'dormir' }))),
      h('section.placa.rolar', { 'data-sc': 'p2' }, h('h1', `Conquistas: ${P.ach.filter(x => x.done).length} de ${P.ach.length}`), h('ul.conq', P.ach.map(x => h('li' + (x.done ? '.feita' : ''), h('b', x.name), h('small', x.desc), x.done ? h('small', 'Feita, +40 XP') : h('span.barra', { style: 'display:block' }, h('i', { style: `width:${Math.max(0, x.v / x.m) * 100}%` })))))));
  }
  e_motorista(c) {
    const ch = { ...(c.character || {}) }; this.pv('previewCharacter', ch); const n = h('input', { type: 'text', maxLength: 18, value: ch.name || c.name || '', oninput: e => ch.name = e.target.value });
    return h('div.lado.medio.solo', h('section.placa', h('h1', 'Motorista'), h('div.rolar', { 'data-sc': 'mo' }, this.field('Nome', n), this.charEditor(ch, x => this.pv('previewCharacter', x))), h('div.rodape', this.btn('Salvar', async () => { if ((ch.name || '').trim().length < 2) throw Error('Dê um nome ao motorista.'); await this.api.saveCharacter({ ...ch, name: ch.name.trim() }); this.toast('Motorista atualizado.', 'ok'); }, 'primario'))));
  }
  t_pausa() {
    const cont = () => this.run(() => this.api.resume ? this.api.resume() : this.hide()); this.onesc = cont; const I = [this.btn('Continuar', cont, 'item', { 'data-auto': 1 }), this.btn('Opções', () => this.show('opcoes', { volta: 'pausa' }), 'item'), this.btn('Controles', () => this.show('controles', { volta: 'pausa' }), 'item'),
      this.btn('Chamar guincho', async () => { if (await this.ask('Chamar o guincho', 'Ele leva o caminhão até um lugar seguro perto daqui e cobra pelo serviço.', 'Chamar')) return this.api.tow(); }, 'item'), this.btn('Voltar ao escritório', async () => { if (await this.ask('Voltar ao escritório', 'Se houver frete em andamento, você abandona a carga e paga multa.', 'Voltar assim mesmo', true)) return this.api.toOffice(); }, 'item'), this.btn('Sair ao menu', () => this.sair(), 'item')];
    return h('div.lado.entrada.menu.pausa', h('h1.titulo', 'Parada rápida'), filete(), h('nav', { 'data-nav': 'v' }, I));
  }
  async t_opcoes(d) {
    const s = await this.get('settings') || {}, v = () => this.show(d.volta || this.prev || 'menu'); d.volta ||= this.prev; this.onesc = v; const set = (k, x) => { s[k] = x; this.run(() => this.api.setSetting(k, x)); };
    const R = (k, t, a = 0, b = 1, st = .01, f = pct) => { const o = h('output', f(s[k] ?? a)), i = h('input', { type: 'range', min: a, max: b, step: st, 'aria-label': t, oninput: e => { o.textContent = f(+e.target.value); i.style.setProperty('--p', (e.target.value - a) / (b - a) * 100 + '%'); set(k, +e.target.value); } }); i.value = s[k] ?? a; i.style.setProperty('--p', ((s[k] ?? a) - a) / (b - a) * 100 + '%'); return h('div.ajuste', h('span', t), i, o); };
    const seg = (k, t, L) => h('div.ajuste', h('span', t), h('div.seg', { 'data-nav': 'h', role: 'group', 'aria-label': t }, L.map(([x, n]) => h('button', { type: 'button', 'aria-pressed': String(s[k] === x), onclick: e => { set(k, x); for (const q of e.currentTarget.parentNode.children) q.setAttribute('aria-pressed', String(q === e.currentTarget)); } }, n))));
    return this.side('medio', 'Opções', h('div.rolar', h('h2', 'Imagem'), seg('quality', 'Qualidade', [...(TOUCH ? [['leve', 'Celular']] : []), ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]), R('fov', 'Campo de visão', 55, 90, 1, x => num(x) + '°'), h('h2', 'Som'), R('volMaster', 'Geral'), R('volMotor', 'Motor'), R('volMusica', 'Rádio'), seg('voz', 'GPS falado', [[true, 'Ligado'], [false, 'Desligado']]), h('h2', 'Direção'), seg('autoGear', 'Câmbio', [[true, 'Automático'], [false, 'Manual']]), TOUCH ? seg('direcao', 'Direção no celular', [['volante', 'Volante'], ['botoes', 'Botões'], ['inclinar', 'Inclinar']]) : null, R('sens', 'Sensibilidade do volante'), R('traffic', 'Trânsito na estrada'), seg('cansaco', 'Cansaço e sono', [[true, 'Ligado'], [false, 'Desligado']]), seg('dicas', 'Dicas de teclas na tela', [[true, 'Mostrar'], [false, 'Esconder']])), h('div.rodape', this.btn('Voltar', v, 'primario', { 'data-auto': 1 })));
  }
  t_controles(d) { if (TOUCH) { d.volta ||= this.prev; const v = () => this.show(d.volta || 'menu'); this.onesc = v; return this.side('largo', 'Controles', h('dl.teclas.rolar', [['Volante', 'Arraste para os lados. Solte e ele volta'], ['Acelera', 'Segure para andar'], ['Freio / ré', 'Segure para frear. Parado, engata a ré'], ['Freio de mão', 'Solte antes de sair'], ['Dedo na tela', 'Arraste para olhar em volta. Dois dedos aproximam'], ['Câmera', 'Troca entre seis visões'], ['Mais', 'Faróis, setas, limpador, socorro, dormir, rádio e foto'], ['Botão amarelo', 'Aparece quando dá para abastecer, dormir ou entregar']].map(([k, a]) => h('div', h('dt', h('kbd', k)), h('dd', a)))), h('div.rodape', this.btn('Voltar', v, 'primario', { 'data-auto': 1 }))); } d.volta ||= this.prev; const v = () => this.show(d.volta || 'menu'); this.onesc = v; return this.side('largo', 'Controles', h('dl.teclas.rolar', { 'data-sc': 'k' }, (this.api.controls || []).map(([k, a]) => h('div', h('dt', String(k).split(/\s*(?:\/|,| ou )\s*/).filter(Boolean).map(x => h('kbd', x))), h('dd', a)))), h('div.rodape', this.btn('Voltar', v, 'primario', { 'data-auto': 1 }))); }
  delivery(r) { return this.show('entrega', r); }
  t_entrega(r) {
    const L = (t, v, neg) => v ? h('tr', h('td', t), h('td.n', { 'data-s': neg ? -1 : 1 }, (neg ? '- ' : '') + brl(Math.abs(v)))) : null, go = () => this.api.toOffice(true); this.onesc = () => this.run(go);
    return h('div.centro', h('article.canhoto', { 'data-ok': r.ok ? 1 : 0 }, h('header', h('div', h('b', 'Canhoto de entrega'), h('small', 'Conhecimento de transporte')), h('span.carimbo', r.ok ? r.late ? 'Com atraso' : 'Entregue' : 'Recusada')), h('p.nota-e', { 'aria-label': `Nota ${r.stars} de 5` }, '★'.repeat(r.stars || 0) + '☆'.repeat(5 - (r.stars || 0))), h('dl.pares', par('Carga', r.cargo?.name || r.cargo), par('Destino', cidade(r.to))), h('table', h('tbody', L('Frete combinado', r.pay), L('Bônus', r.bonus), L('Multas', r.fines, 1), L('Avaria na carga', r.damageCost, 1)), h('tfoot', h('tr', h('th', 'Recebido'), h('td.n', brl(r.total))))), h('p.xp', `+ ${num(r.xp)} XP`, r.levelUp && h('b', typeof r.levelUp === 'number' ? `Você subiu para o nível ${r.levelUp}` : 'Você subiu de nível')), h('div.picote'), this.btn('Assinar e voltar ao escritório', go, 'primario largo', { 'data-auto': 1 })));
  }

  // ---------- HUD ----------
  #hud() {
    const q = this.q = {}, e = (k, s, ...c) => q[k] = h(s, ...c), L = (k, i, t) => { const x = ic(i); x.title = t; return q[k] = x; };
    this.elHud.append(
      h('div.canto-e', e('dinheiro', 'b.din'), e('tempo', 'span'), e('radio', 'span.radio', { hidden: true }), h('div.bate', e('chat', 'div.falas', { role: 'log' }), this.chatIn = h('input', { type: 'text', maxLength: 140, placeholder: 'Mensagem para a sala', 'aria-label': 'Mensagem', hidden: true, onblur: () => this.closeChat() }))),
      e('placaV', 'div.limite', h('span')), h('div.painel', h('div.luzes', L('bl', 'left', 'Seta esquerda'), L('lo', 'low', 'Farol baixo'), L('hi', 'high', 'Farol alto'), L('wi', 'wiper', 'Limpador'), L('re', 'ret', 'Retarder'), L('pa', 'park', 'Freio de estacionamento'), q.cr = h('span.cr', ic('cruise'), q.crv = h('b')), L('br', 'right', 'Seta direita')),
        h('div.mostra', e('vel', 'div.vel', q.v = h('b'), h('small', 'km/h')), h('div.marcha', q.g = h('b'), h('span.rpm', q.rpm = h('i')))), h('div.niveis', ...[['f', 'Diesel'], ['a', 'Ar'], ['d', 'Caminhão'], ['z', 'Descanso']].map(([k, t]) => h('div', h('small', t), h('span.barra', q[k] = h('i')))))),
      h('div.gps', e('frete', 'div.cartao', h('div', q.jc = h('b'), q.jp = h('span.din')), q.jt = h('span'), h('div', q.jl = h('span'), q.jd = h('span'))), h('div.tela', h('div.nav', q.ni = h('span.seta'), h('div', q.nd = h('b'), q.nt = h('span'))), q.cv = h('canvas'), h('div.pe', q.dist = h('span'), q.eta = h('span'), q.hora = h('span')))));
  }
  setHudVisible(b) { this.elHud.hidden = !b; if (!b) { this.prompt(null); this.closeChat(); } }
  hud(d) {
    const q = this.q, t = (n, v) => { if (n._v !== v) n.textContent = n._v = v; }, on = (n, v, c = 'on') => n.classList.toggle(c, !!v), w = (n, v) => { v = Math.round(cl01(v) * 100); if (n._v !== v) { n._v = v; n.style.transform = `scaleX(${v / 100})`; } };
    const sp = Math.round(Math.abs(d.speed || 0)), W = WEATHER[d.weather]?.name || d.weather; t(q.dinheiro, brl(d.money)); t(q.tempo, `Dia ${d.day}, ${W}${d.temp != null ? ', ' + Math.round(d.temp) + ' °C' : ''}`);
    q.placaV.hidden = !d.limit; t(q.placaV.firstChild, String(d.limit || '')); on(q.placaV, d.limit && sp > d.limit + 3, 'excesso'); on(this.elHud, d.cabin, 'cabine'); t(q.v, String(sp)); t(q.g, String(d.gear ?? 'N')); w(q.rpm, d.rpm); on(q.rpm, d.rpm > .85, 'alto');
    w(q.f, d.fuel); on(q.f, d.fuel < .15, 'ruim'); const ar = d.air > 1 ? d.air / 10 : d.air; w(q.a, ar); on(q.a, ar < .45, 'ruim'); w(q.d, 1 - (d.damage || 0)); on(q.d, d.damage > .5, 'ruim'); q.z.parentNode.parentNode.hidden = d.rest == null; if (d.rest != null) { w(q.z, d.rest); on(q.z, d.rest < .2, 'ruim'); }
    on(q.lo, d.lights); on(q.hi, d.high); on(q.bl, d.blinkL); on(q.br, d.blinkR); on(q.wi, d.wiper); on(q.re, d.retarder); on(q.pa, d.park); on(q.cr, d.cruise); t(q.crv, d.cruise && d.cruise !== true ? String(Math.round(d.cruise)) : '');
    const j = d.job; q.frete.hidden = !j; if (j) { t(q.jc, j.cargo?.name || j.cargo); t(q.jp, brl(j.pay)); t(q.jt, 'Para ' + cidade(j.to)); t(q.jl, j.leftMin < 0 ? 'Atrasado ' + mins(-j.leftMin) : 'Prazo ' + mins(j.leftMin)); on(q.jl, j.leftMin < (j.etaMin || 0), 'ruim'); t(q.jd, d.cargoDamage > .005 ? 'Avaria ' + pct(d.cargoDamage) : 'Carga intacta'); on(q.jd, d.cargoDamage > .05, 'ruim'); }
    t(q.dist, j ? num(j.distKm) + ' km' : 'Rota livre'); t(q.eta, j ? mins(j.etaMin) : ''); t(q.hora, d.clock || '');
    const n = d.nav; q.ni.parentNode.hidden = !n; if (n) { const tn = IC[n.turn] ? n.turn : 'reto'; if (q._t !== tn) { q._t = tn; q.ni.replaceChildren(ic(tn)); } t(q.nd, typeof n.dist === 'number' ? n.dist >= 1000 ? N1.format(n.dist / 1000) + ' km' : Math.round(n.dist / 10) * 10 + ' m' : n.dist || ''); t(q.nt, n.text || ''); }
    if (this.elHud.hidden || !this.map || d.x == null) return; const alvo = sp > 70 ? .19 : sp > 35 ? .27 : .4; this.gs = this.gs ? this.gs + (alvo - this.gs) * .12 : alvo;
    this.map.draw(q.cv, { x: d.x, z: d.z, s: this.gs, rot: -(d.heading || 0) - Math.PI / 2 }, { k: this.escala, cy: .7, route: d.route, peers: d.peers, traffic: d.traffic, facil: true, me: { x: d.x, z: d.z, heading: d.heading } });
  }
  radio(nome) { const r = this.q.radio; clearTimeout(this._r); r.hidden = !nome; if (!nome) return; r.textContent = 'Rádio: ' + nome; this._r = setTimeout(() => r.hidden = true, 5000); }
  chat(nm, texto) { const f = this.q.chat, l = h('p', h('b', String(nm).slice(0, 20) + ': '), String(texto).slice(0, 200)); f.append(l); while (f.children.length > 6) f.firstChild.remove(); setTimeout(() => l.classList.add('velha'), 12000); }
  openChat() { this.chatIn.hidden = false; this.chatIn.value = ''; this.elHud.classList.add('falando'); this.chatIn.focus(); }
  closeChat() { if (!this.chatIn || this.chatIn.hidden) return; this.chatIn.hidden = true; this.elHud.classList.remove('falando'); this.chatIn.blur(); }
}
const TAG = { urgente: 'Urgente', fragil: 'Frágil' };
const nome = o => typeof o === 'string' ? o : o?.name || '';
const hora = v => v == null ? '' : typeof v === 'string' ? v : `${String(Math.floor(v) % 24).padStart(2, '0')}:${String(Math.floor(v % 1 * 60)).padStart(2, '0')}`;
const hrs = v => mins((v || 0) * 60);
const par = (a, b) => [h('dt', a), h('dd', b ?? '')];
