// Telas rápidas por cima da estrada: ajuda de teclas, mapa grande, modo foto, nome da câmera, voz do GPS e sono.
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
export const CAMS = ['Cabine', 'Perseguição', 'Alta', 'Para-choque', 'Vista de cima', 'Lateral para a ré'];
const TIPS = [['C', 'Trocar câmera'], ['1 a 6', 'Câmera direta'], ['G', 'Socorro e oficina'], ['M', 'Mapa'], ['O', 'Modo foto'], ['F1', 'Todos os comandos']];
export class Extras {
  constructor(g) { // g: contexto do main.js
    this.g = g; this.mode = null; const add = (c, t = 'div') => { const e = el(t, 'rb ' + c); e.hidden = true; document.body.append(e); return e; };
    this.tips = add('dicas'); const ul = el('ul'); for (const [k, t] of TIPS) { const li = el('li'); li.append(el('kbd', '', k), el('span', '', t)); ul.append(li); } this.tips.append(ul);
    this.camEl = add('nomecam'); this.camEl.setAttribute('role', 'status'); this.radar = add('radarchip'); this.lid = add('sono'); this.flash = add('flash'); this.box = add('painelx'); this.keys = new Set(); this.said = '';
    addEventListener('keydown', e => { if (!this.mode) return; e.stopImmediatePropagation(); if (e.repeat && this.mode !== 'mapa' || e.timeStamp === this.at) return; if (e.code === 'Escape' || e.code === { ajuda: 'F1', mapa: 'KeyM', foto: 'KeyO' }[this.mode]) { e.preventDefault(); this.close(); return; } if (this.mode === 'foto') { e.preventDefault(); this.keys.add(e.code); if (e.code === 'KeyH') this.hint.hidden = !this.hint.hidden; } if (this.mode === 'mapa') { const z = { Equal: 1.3, NumpadAdd: 1.3, Minus: 1 / 1.3, NumpadSubtract: 1 / 1.3 }[e.code]; if (z) this.zoom(z); const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (m) { e.preventDefault(); this.v.x += m[0] * 80 / this.v.s; this.v.z += m[1] * 80 / this.v.s; this.draw(); } } }, true);
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear()); addEventListener('resize', () => this.mode === 'mapa' && this.draw());
  }
  get open() { return !!this.mode; }
  camera(i) { this.camEl.textContent = CAMS[i]; this.camEl.hidden = false; clearTimeout(this.ct); this.ct = setTimeout(() => this.camEl.hidden = true, 1600); }
  close() { const m = this.mode; if (!m) return; this.mode = null; this.box.hidden = true; this.box.replaceChildren(); this.keys.clear(); this.g.resume(m); }
  show(m, ev) { this.at = ev?.timeStamp; this.mode = m; this.g.pause(); const b = this.box; b.dataset.m = m; b.hidden = false; b.replaceChildren(); this.camEl.hidden = true; this[m](b); }
  ajuda(b) { const c = el('section', 'ajuda'); c.append(el('h1', '', 'Comandos')); const d = el('dl'); for (const [k, t] of this.g.controls()) { const r = el('div'), q = el('dt'); for (const x of String(k).split(/\s*\/\s*/)) q.append(el('kbd', '', x)); r.append(q, el('dd', '', t)); d.append(r); } const x = el('button', 'primario', 'Voltar para a estrada (Esc)'); x.onclick = () => this.close(); c.append(d, x); b.append(c); x.focus(); }
  mapa(b) {
    const c = this.cv = el('canvas'), x = el('button', 'primario', 'Fechar mapa (M)'), p = el('p', '', 'Arraste para mover, roda do mouse para aproximar'); x.onclick = () => this.close(); const f = el('footer'); f.append(p, x); b.append(c, f); const r = this.g.rig(); this.v = { x: r.x, z: r.z, s: .035 }; let d = null;
    c.onpointerdown = e => { d = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointerup = c.onpointercancel = () => d = null; c.onpointermove = e => { if (!d) return; this.v.x -= (e.clientX - d[0]) / this.v.s; this.v.z -= (e.clientY - d[1]) / this.v.s; d = [e.clientX, e.clientY]; this.draw(); }; c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0014)); }, { passive: false }); this.draw(); document.fonts?.ready.then(() => this.mode === 'mapa' && this.draw());
  }
  zoom(k) { this.v.s = Math.max(.004, Math.min(.5, this.v.s * k)); this.draw(); }
  draw() { this.g.map().draw(this.cv, this.v, { labels: true, facil: true, paises: true, ...this.g.mapInfo() }); }
  foto(b) { this.hint = el('p', 'fotodica', 'WASD move, Q e E descem e sobem, arraste o mouse para olhar, Shift acelera. H esconde este texto. O sai.'); b.append(this.hint); this.cam = this.g.photoStart(); }
  photo(dt, camera, ground) { const k = c => this.keys.has(c) ? 1 : 0, p = this.cam, v = (k('ShiftLeft') || k('ShiftRight') ? 30 : 9) * dt, f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown'), r = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), c = Math.cos(p.a), s = Math.sin(p.a), ce = Math.cos(p.e), se = Math.sin(p.e); p.x += (c * ce * f - s * r) * v; p.z += (s * ce * f + c * r) * v; p.y += (se * f + k('KeyE') - k('KeyQ')) * v; const o = this.g.rig(), dx = p.x - o.x, dz = p.z - o.z, D = Math.hypot(dx, dz); if (D > 140) { p.x = o.x + dx / D * 140; p.z = o.z + dz / D * 140; } p.y = Math.max(ground(p.x, p.z) + .4, Math.min(o.y + 90, p.y)); camera.position.set(p.x, p.y, p.z); camera.lookAt(p.x + c * ce, p.y + se, p.z + s * ce); }
  look(dx, dy) { if (this.mode !== 'foto') return false; this.cam.a += dx * .004; this.cam.e = Math.max(-1.4, Math.min(1.4, this.cam.e - dy * .004)); return true; }
  // GPS falado, com a voz em português do próprio navegador
  say(t) { try { const S = window.speechSynthesis; if (!S || !this.g.voice()) return false; const v = S.getVoices().filter(v => /^pt/i.test(v.lang)), q = v.find(v => /br/i.test(v.lang)) || v[0]; if (!q) return false; const u = new SpeechSynthesisUtterance(t); u.voice = q; u.lang = q.lang; u.volume = Math.min(1, this.g.volume()); S.cancel(); S.speak(u); return true; } catch { return false; } }
  nav(n) { if (!n) return; const st = n.dist < 170 ? 2 : n.dist < 850 ? 1 : 0, k = n.text + Math.round(n.i ?? 0); if (this.nk !== k) { this.nk = k; this.ns = 0; } if (st > this.ns) { this.ns = st; this.last = st === 2 ? n.text : `Em ${Math.round(n.dist / 100) * 100} metros, ${n.text[0].toLowerCase() + n.text.slice(1)}`; this.say(this.last.replace('Av.', 'Avenida').replace(/BR-(\d+)/g, 'BR $1').replace(/SP-(\d+)/g, 'SP $1')); } }
  tick(d) { // {drive, tips, radar:{d,lim,over}, tired}
    this.tips.hidden = !(d.drive && d.tips); const r = d.drive && d.radar; this.radar.hidden = !r; if (r) { const t = `Radar em ${Math.max(10, Math.round(r.d / 10) * 10)} m: ${r.lim}`; if (this.radar.textContent !== t) this.radar.textContent = t; this.radar.classList.toggle('alto', r.over); }
    const s = d.drive ? Math.max(0, Math.min(1, (d.tired - .95) / .3)) : 0; this.lid.hidden = !s; if (s) this.lid.style.setProperty('--s', s.toFixed(2));
  }
  snap() { this.flash.hidden = false; this.flash.classList.remove('vai'); void this.flash.offsetWidth; this.flash.classList.add('vai'); setTimeout(() => this.flash.hidden = true, 350); }
}
