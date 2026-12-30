// Texturas procedurais do mundo (canvas). Dono: agente MUNDO.
import * as THREE from 'three';
import { rng } from './network.js';
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
export function tex(c, { wrap = true, srgb = true, aniso = 8 } = {}) { const t = new THREE.CanvasTexture(c); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
function grain(g, w, h, amp, R = Math.random, blur = 0) { const d = g.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const n = (R() - .5) * amp; a[i] += n; a[i + 1] += n; a[i + 2] += n; } g.putImageData(d, 0, 0); }
// ruído de solo em tons próximos do branco (multiplica a cor do vértice)
export function groundTex() {
  const [c, g] = cv(512, 512), R = rng(3); g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const x = R() * 512, y = R() * 512, r = 2 + R() * 13, l = 165 + R() * 90 | 0; g.fillStyle = `rgba(${l},${l},${l - 8},.16)`; for (const ox of [0, -512, 512]) for (const oy of [0, -512, 512]) if (x + ox > -20 && x + ox < 532 && y + oy > -20 && y + oy < 532) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * .6, R() * 3, 0, 7); g.fill(); } }
  for (let i = 0; i < 15000; i++) { const l = 130 + R() * 125 | 0; g.strokeStyle = `rgba(${l},${l},${l - 15},.42)`; const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 5, y - 3 - R() * 6); g.stroke(); }
  grain(g, 512, 512, 26, R); return tex(c);
}
function asphaltBase(w, h, R, l = 74) {
  const [c, g] = cv(w, h); g.fillStyle = `rgb(${l},${l},${l + 2})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 90, q = g.createRadialGradient(x, y, 0, x, y, r), d = R() < .5 ? '0,0,0' : '150,145,135'; q.addColorStop(0, `rgba(${d},.045)`); q.addColorStop(1, `rgba(${d},0)`); g.fillStyle = q; for (const oy of [-h, 0, h]) { g.setTransform(1, 0, 0, 1, 0, oy); g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.setTransform(1, 0, 0, 1, 0, 0); }
  return [c, g];
}
// textura cobre a largura toda e 12 m ao longo (4 m de traço + 8 m de vão)
export function roadTex(half, lines, wheels, broken) {
  const W = 1024, H = 512, R = rng(half * 100 | 0), [c, g] = asphaltBase(W, H, R), X = m => (m + half) / (2 * half) * W, px = W / (2 * half);
  for (const w of wheels) for (const o of [-.95, .95]) { const x = X(w + o), q = g.createLinearGradient(x - .5 * px, 0, x + .5 * px, 0); q.addColorStop(0, 'rgba(20,20,22,0)'); q.addColorStop(.5, 'rgba(20,20,22,.26)'); q.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = q; g.fillRect(x - .5 * px, 0, px, H); }
  g.strokeStyle = 'rgba(22,22,24,.55)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += (R() - .5) * 26, y += R() * 18); g.stroke(); }
  for (const e of [0, W - .45 * px]) { g.fillStyle = 'rgba(134,104,78,.4)'; g.fillRect(e, 0, .45 * px, H); }
  for (const [m, col, dash, wd = .15] of lines) { g.fillStyle = col === 'y' ? '#e2ab22' : '#e6e6e0'; const x = X(m) - wd * px / 2; if (dash) g.fillRect(x, 0, wd * px, H / 3); else g.fillRect(x, 0, wd * px, H); }
  grain(g, W, H, 22, R); return tex(c, { aniso: 16 });
}
export function plainAsphalt() { const [c, g] = asphaltBase(512, 512, rng(8), 78); grain(g, 512, 512, 22); return tex(c, { aniso: 8 }); }
export function concreteTex() { const R = rng(4), [c, g] = asphaltBase(512, 512, R, 158); g.fillStyle = 'rgba(60,58,54,.6)'; for (let i = 0; i < 2; i++) { g.fillRect(i * 256, 0, 3, 512); g.fillRect(0, i * 256, 512, 3); } for (let i = 0; i < 9; i++) { const x = R() * 512, y = R() * 512, r = 12 + R() * 40, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(30,28,26,.28)'); q.addColorStop(1, 'rgba(30,28,26,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } grain(g, 512, 512, 18, R); return tex(c); }
// fachada 8x8 janelas = 25,6 m; devolve [cor, emissivo]
export function facadeTex(kind) {
  const [c, g] = cv(512, 512), [m, k] = cv(512, 512), R = rng(kind * 91 + 7); k.fillStyle = '#000'; k.fillRect(0, 0, 512, 512); g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = i * 64, y = j * 64; let w, h, ox, oy;
    if (kind === 1) { w = 60; h = 50; ox = 2; oy = 6; } else if (kind === 2) { w = 30; h = 34; ox = 17; oy = 14; } else { const b = i % 4 < 2; w = b ? 50 : 26; h = b ? 40 : 28; ox = b ? 7 : 19; oy = b ? 12 : 16; }
    const q = g.createLinearGradient(0, y + oy, 0, y + oy + h), t = R(); q.addColorStop(0, kind === 1 ? `rgb(${70 + t * 25},${105 + t * 25},${132 + t * 25})` : `rgb(${50 + t * 35},${62 + t * 35},${74 + t * 35})`); q.addColorStop(1, kind === 1 ? '#34505f' : '#252d35');
    g.fillStyle = q; g.fillRect(x + ox, y + oy, w, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + ox + w / 2 - 1, y + oy, 2, h);
    if (kind !== 1) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + ox, y + oy, w, 3); if (R() < .3) { g.fillStyle = 'rgba(230,220,200,.75)'; g.fillRect(x + ox, y + oy, w * .4, h); } if (R() < .22) { g.fillStyle = '#c9c9c6'; g.fillRect(x + ox + w - 14, y + oy + h + 2, 14, 8); } }
    if (kind === 0 && i % 4 < 2) { g.fillStyle = 'rgba(60,70,75,.85)'; g.fillRect(x + 2, y + 44, 60, 14); g.fillStyle = '#fbf9f3'; g.fillRect(x, y + 58, 64, 5); }
    if (kind === 2) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x, y + 60, 64, 4); }
    if (R() < .4) { k.fillStyle = ['#ffd58c', '#ffe9bf', '#ffc36b', '#dfeaff'][R() * 4 | 0]; k.globalAlpha = .45 + R() * .55; k.fillRect(x + ox, y + oy, w, h); k.globalAlpha = 1; }
  }
  grain(g, 512, 512, 12, R); return [tex(c), tex(m)];
}
export function waterNormal() { const [c, g] = cv(256, 256), d = g.createImageData(256, 256), T = Math.PI * 2 / 256; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let a = 0, b = 0; for (const [u, v, A, p] of [[3, 2, 1, 0], [-4, 5, .8, 1], [7, -3, .6, 2], [9, 8, .5, 4], [-12, 5, .4, 3], [15, 17, .28, 5]]) { const s = Math.cos((u * x + v * y) * T + p) * A; a += s * u / 12; b += s * v / 12; } const i = (y * 256 + x) * 4; d.data[i] = 128 + a * 38; d.data[i + 1] = 128 + b * 38; d.data[i + 2] = 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return tex(c, { srgb: false }); }
export function poolTex() { const [c, g] = cv(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,150,1)'); q.addColorStop(.35, 'rgba(255,196,120,.55)'); q.addColorStop(.7, 'rgba(255,186,105,.16)'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tex(c, { wrap: false }); }

// atlas 4x4 de plantas pintadas folha a folha
export const SP = { mata: 0, alta: 1, ipe: 2, roxo: 3, coqueiro: 4, palmeira: 5, araucaria: 6, cerrado: 7, eucalipto: 8, arbusto: 9, capim: 10, soja: 11, cana: 12, alamo: 13, seco: 14, mangueira: 15 };
export function plantAtlas() {
  const N = 2048, S = 512, [c, g] = cv(N, N), R = rng(77);
  const trunk = (pts, w0, w1, col) => { for (let i = 0; i < pts.length - 1; i++) { const t = i / (pts.length - 1), w = w0 + (w1 - w0) * t; const [a, b] = [pts[i], pts[i + 1]]; g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.strokeStyle = 'rgba(255,235,200,.22)'; g.lineWidth = w * .3; g.beginPath(); g.moveTo(a[0] - w * .25, a[1]); g.lineTo(b[0] - w * .25, b[1]); g.stroke(); } };
  const blob = (x, y, rx, ry, n, dark, light, s = 6) => { for (let i = 0; i < n; i++) { const a = R() * 7, q = Math.sqrt(R()), px = x + Math.cos(a) * q * rx, py = y + Math.sin(a) * q * ry, l = Math.min(1, Math.max(0, .5 - (py - y) / ry * .48 - (px - x) / rx * .16 + (R() - .5) * .45)); g.fillStyle = `rgb(${dark.map((d, k) => d + (light[k] - d) * l | 0).join()})`; g.beginPath(); g.ellipse(px, py, s * (.5 + R()), s * (.3 + R() * .5), R() * 3, 0, 7); g.fill(); } };
  const crown = (bl, n, d, l, s) => { for (const b of bl) blob(b[0], b[1] + 5, b[2] * .96, b[3] * .96, n * .5, d.map(v => v * .55), d, s * 1.3); bl.sort((a, b) => a[1] - b[1]); for (const b of bl) blob(...b, n, d, l, s); };
  const rb = (x, y, rx, ry, k, r) => Array.from({ length: k }, () => { const a = R() * 7, q = Math.sqrt(R()) * .8; return [x + Math.cos(a) * q * rx, y + Math.sin(a) * q * ry, r * (.7 + R() * .6), r * (.5 + R() * .45)]; });
  const frond = (x, y, a, L, droop, d, l, w = 26) => { let px = x, py = y; for (let i = 0; i < 26; i++) { const t = i / 26, an = a + droop * t * t * (Math.cos(a) >= 0 ? 1 : -1), nx = px + Math.cos(an) * L / 26, ny = py + Math.sin(an) * L / 26, ww = w * Math.sin(Math.PI * (.12 + t * .86)); for (const sd of [-1, 1]) { const s = R() * .5 + (Math.sin(an) < 0 ? .35 : .1); g.strokeStyle = `rgb(${d.map((v, k) => v + (l[k] - v) * s | 0).join()})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(an + sd * 1.05) * ww, py + Math.sin(an + sd * 1.05) * ww + ww * .35); g.stroke(); } g.strokeStyle = '#6f7a3c'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; } };
  const blade = (x, h, lean, d, l, w = 3) => { const s = R(); g.strokeStyle = `rgb(${d.map((v, k) => v + (l[k] - v) * s | 0).join()})`; g.lineWidth = w * (.6 + R() * .7); g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + lean * .3, 512 - h * .7, x + lean, 512 - h); g.stroke(); };
  const br = '#5b4634', G1 = [32, 56, 26], G2 = [122, 150, 74];
  const D = [
    () => { trunk([[256, 512], [252, 420], [262, 330]], 30, 20, br); trunk([[258, 380], [170, 270]], 14, 8, br); trunk([[258, 370], [350, 260]], 14, 8, br); crown(rb(256, 205, 190, 150, 19, 82), 420, G1, G2, 6); },
    () => { trunk([[256, 512], [262, 380], [254, 250]], 26, 14, '#8a7a66'); trunk([[258, 300], [180, 190]], 9, 5, '#8a7a66'); trunk([[258, 290], [335, 180]], 9, 5, '#8a7a66'); crown([...rb(256, 130, 145, 90, 13, 66), ...rb(250, 290, 80, 60, 4, 42)], 360, [30, 60, 34], [112, 150, 84], 5); },
    () => { trunk([[256, 512], [250, 400], [262, 330]], 22, 15, '#6a5645'); for (const [x, y] of [[130, 220], [200, 150], [300, 140], [380, 210], [340, 280], [170, 290]]) trunk([[258, 350], [x, y]], 9, 3, '#6a5645'); crown(rb(256, 200, 190, 130, 26, 40), 170, [190, 130, 14], [250, 218, 70], 5); },
    () => { trunk([[256, 512], [262, 400], [254, 330]], 22, 15, '#6a5645'); for (const [x, y] of [[130, 220], [200, 150], [300, 140], [380, 210]]) trunk([[258, 350], [x, y]], 9, 3, '#6a5645'); crown(rb(256, 200, 180, 125, 24, 40), 170, [128, 62, 118], [218, 146, 204], 5); },
    () => { trunk([[236, 512], [240, 420], [252, 300], [274, 170]], 17, 11, '#8d7a62'); for (let i = 0; i < 15; i++) frond(274, 165, -Math.PI * (i / 14) * 1.16 + .25, 165 + R() * 40, 1.25, [38, 78, 24], [150, 184, 74], 34); g.fillStyle = '#7a7a2c'; for (const [x, y] of [[262, 180], [282, 184], [272, 190]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } },
    () => { trunk([[256, 512], [256, 300], [256, 140]], 24, 15, '#a39c8f'); trunk([[256, 150], [256, 105]], 15, 11, '#5f8a3c'); for (let i = 0; i < 15; i++) frond(256, 108, -Math.PI * (i / 14) * 1.2 + .3, 120 + R() * 22, 1.2, [28, 70, 26], [122, 168, 70], 28); },
    () => { trunk([[256, 512], [256, 300], [256, 90]], 20, 11, '#6d5a48'); for (let k = 0; k < 5; k++) { const y = 92 + k * 38, w = 205 - k * 26; for (const s of [-1, 1]) for (const f of [1, .62]) { const ex = 256 + s * w * f, ey = y - 34 * f + (f < 1 ? 14 : 0); g.strokeStyle = '#5d4a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(256, y + 26); g.quadraticCurveTo(256 + s * w * f * .6, y + 32, ex, ey); g.stroke(); blob(ex, ey - 6, 46, 21, 330, [18, 44, 26], [84, 124, 66], 5); } } blob(256, 74, 70, 24, 420, [18, 44, 26], [84, 124, 66], 5); },
    () => { trunk([[256, 512], [236, 440], [268, 380], [240, 320]], 26, 16, '#4c3b2e'); for (const p of [[[240, 330], [160, 300], [130, 230]], [[250, 350], [330, 310], [372, 230]], [[240, 320], [262, 240], [230, 180]]]) trunk(p, 13, 6, '#4c3b2e'); crown([[130, 215, 80, 46], [372, 215, 84, 48], [232, 165, 92, 54], [300, 230, 60, 34], [185, 260, 50, 28]], 330, [58, 68, 28], [152, 156, 78], 6); },
    () => { trunk([[256, 512], [258, 300], [254, 90]], 17, 6, '#b9ab97'); crown([...rb(256, 160, 72, 125, 15, 44), [256, 60, 40, 40]], 230, [46, 74, 46], [134, 164, 106], 5); },
    () => { crown(rb(256, 400, 190, 75, 15, 72), 380, [36, 58, 22], [124, 150, 66], 6); },
    () => { for (let i = 0; i < 520; i++) blade(60 + R() * 392, 150 + R() * 270, (R() - .5) * 190, [74, 98, 38], [164, 180, 92], 4); },
    () => { for (let k = 0; k < 7; k++) blob(40 + k * 72, 330 + R() * 30, 56, 130, 420, [30, 74, 20], [118, 172, 52], 9); for (let k = 0; k < 7; k++) blob(40 + k * 72, 450, 40, 60, 160, [24, 52, 18], [70, 110, 40], 8); },
    () => { for (let i = 0; i < 640; i++) blade(20 + R() * 472, 250 + R() * 240, (R() - .5) * 170, [70, 104, 30], [184, 200, 88], 6); },
    () => { trunk([[256, 512], [256, 120]], 14, 4, '#7b6b58'); crown(Array.from({ length: 17 }, (_, i) => [256 + (R() - .5) * 34, 60 + i * 24, 30 + Math.sin(i / 17 * 3) * 28, 32]), 220, [40, 66, 24], [142, 164, 62], 5); },
    () => { for (let i = 0; i < 330; i++) blade(90 + R() * 332, 60 + R() * 210, (R() - .5) * 260, [104, 96, 58], [188, 172, 112], 4); },
    () => { trunk([[256, 512], [256, 400]], 40, 34, '#4e3d2f'); crown(rb(256, 250, 205, 165, 24, 80), 420, [26, 50, 24], [98, 130, 62], 6); },
  ];
  D.forEach((f, i) => { g.save(); g.beginPath(); g.rect(i % 4 * S + 3, (i >> 2) * S + 3, S - 6, S - 3); g.clip(); g.translate(i % 4 * S, (i >> 2) * S); f(); g.restore(); });
  // cor média nos transparentes (evita halo escuro nos mipmaps)
  const d = new Uint8Array(g.getImageData(0, 0, N, N).data.buffer);
  for (let q = 0; q < 16; q++) { const X = q % 4 * S, Y = (q >> 2) * S; let r = 0, gg = 0, b = 0, n = 0; for (let y = 0; y < S; y += 3) for (let x = 0; x < S; x += 3) { const i = ((Y + y) * N + X + x) * 4; if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } } r = r / n | 0; gg = gg / n | 0; b = b / n | 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = ((Y + y) * N + X + x) * 4; if (d[i + 3] < 20) { d[i] = r; d[i + 1] = gg; d[i + 2] = b; } } }
  const t = new THREE.DataTexture(d, N, N); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// placas: atlas fixo 4x8 de 512x256
const F = (g, s, w = 'bold') => { g.font = `${w} ${s}px "Arial Narrow",Arial,sans-serif`; };
const fit = (g, t, x, y, s, max, w) => { do F(g, s, w); while (g.measureText(t).width > max && --s > 8); g.fillText(t, x, y); };
const panel = (g, bg, bd) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 256); if (bd) { g.strokeStyle = bd; g.lineWidth = 8; g.strokeRect(11, 11, 490, 234); } g.textAlign = 'center'; g.textBaseline = 'middle'; };
const ad = (bg, fg, a, b, dec) => g => { panel(g, bg); if (dec) dec(g); g.fillStyle = fg; fit(g, a, 256, 98, 78, 470, '900'); fit(g, b, 256, 190, 38, 470); };
const plain = (bg, fg, t, bd) => g => { panel(g, bg, bd); g.fillStyle = fg; fit(g, t, 256, 134, 118, 460, '900'); };
const lim = n => g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c8201c'; g.beginPath(); g.arc(256, 128, 126, 0, 7); g.fill(); g.fillStyle = '#f7f6f0'; g.beginPath(); g.arc(256, 128, 100, 0, 7); g.fill(); g.fillStyle = '#111'; F(g, n > 99 ? 96 : 112, '900'); g.fillText(n, 256, 122); F(g, 28); g.fillText('km/h', 256, 188); };
const sun = (g) => { g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(256, 300); g.arc(256, 300, 420, -Math.PI + i * .36, -Math.PI + i * .36 + .17); g.fill(); } };
const SIGNS = {
  ad0: ad('#e8b21e', '#7b1d12', 'PASTEL DO ZÉ', 'O caldo de cana é por conta da sogra', sun), ad1: ad('#17603a', '#fff', 'BANCO CONFIA', 'Seu dinheiro rodando mais que você', sun), ad2: ad('#c2261c', '#ffe9a8', 'PNEU BÃO', 'Recapado, mas com sentimento', sun),
  ad3: ad('#123f7a', '#fff', 'COLCHÃO SONINHO', 'Melhor que a cama da cabine. Juramos.', sun), ad4: ad('#f3efe2', '#4a2a16', 'CAFÉ ACORDA PEÃO', 'Dois goles e você vê o Uruguai', null), ad5: ad('#6a1f7a', '#ffd83d', 'FORRÓ DO TONHÃO', 'Sexta e sábado. Domingo, ressaca.', sun),
  ad6: ad('#e8641b', '#fff', 'CHURRASCARIA TCHÊ', 'Rodízio 24h, 2 km. Buzine se for vegano', sun), ad7: ad('#0f7c8c', '#fff', 'POUSADA DO SOSSEGO', 'Aceita caminhão, sogra e cachorro', sun),
  l100: lim(100), l80: lim(80), l50: lim(50), pedagio: plain('#12529b', '#fff', 'PEDÁGIO', '#fff'), aduana: plain('#12529b', '#fff', 'ADUANA / RECEITA', '#fff'), balanca: plain('#12529b', '#fff', 'BALANÇA', '#fff'),
  loja: plain('#c2261c', '#fff', 'CONVENIÊNCIA'), rest: plain('#8a3b12', '#ffe3a3', 'RESTAURANTE 24H'), borr: plain('#e8b21e', '#1b1b1b', 'BORRACHARIA'),
  preco: g => { panel(g, '#101418'); g.fillStyle = '#ffd23d'; g.textAlign = 'left'; ['DIESEL S10  6,10', 'DIESEL       5,94', 'ARLA 32     3,49', 'BANHO      GRÁTIS'].forEach((t, i) => { F(g, 46); g.fillStyle = i % 2 ? '#fff' : '#ffd23d'; g.fillText(t, 26, 40 + i * 58); }); },
  d1: plain('#e8b21e', '#111', '1'), d2: plain('#e8b21e', '#111', '2'), d3: plain('#e8b21e', '#111', '3'), d4: plain('#e8b21e', '#111', '4'),
  curva: g => { panel(g, '#e8b21e', '#111'); g.fillStyle = '#111'; for (let i = 0; i < 3; i++) { g.beginPath(); const x = 80 + i * 130; g.moveTo(x, 40); g.lineTo(x + 50, 40); g.lineTo(x + 110, 128); g.lineTo(x + 50, 216); g.lineTo(x, 216); g.lineTo(x + 60, 128); g.fill(); } },
  xadrez: g => { panel(g, '#fff'); g.fillStyle = '#c8201c'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(i * 110 - 20, 256); g.lineTo(i * 110 + 35, 256); g.lineTo(i * 110 + 135, 0); g.lineTo(i * 110 + 80, 0); g.fill(); } }, etiq: plain('#1d7a3c', '#fff', 'COBRANÇA AUTOMÁTICA'), reduza: plain('#e8b21e', '#111', 'REDUZA A VELOCIDADE', '#111'), pesados: plain('#e8b21e', '#111', 'CAMINHÕES À DIREITA', '#111'), frase: plain('#1c6b3a', '#fff', 'USE O CINTO. VOLTE PRA CASA.', '#fff'),
};
export const signUV = {};
export function signAtlas() { const [c, g] = cv(2048, 2048); Object.entries(SIGNS).forEach(([k, f], i) => { const X = i % 4 * 512, Y = (i >> 2) * 256; g.save(); g.beginPath(); g.rect(X, Y, 512, 256); g.clip(); g.translate(X, Y); f(g); g.restore(); const p = .002, l = k[0] === 'l' && k !== 'loja'; signUV[k] = [(X + (l ? 128 : 0)) / 2048 + p, 1 - (Y + 256) / 2048 + p, (X + (l ? 384 : 512)) / 2048 - p, 1 - Y / 2048 - p]; }); return tex(c, { wrap: false }); }
// placa verde: linhas [texto, distância]
export function greenSign(lines, bg = '#0c6b3f') { const [c, g] = cv(1024, 512); g.fillStyle = bg; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(18, 18, 988, 476); g.fillStyle = '#fff'; g.textBaseline = 'middle'; const n = lines.length; lines.forEach(([a, b], i) => { const y = 256 + (i - (n - 1) / 2) * (400 / n); g.textAlign = b ? 'left' : 'center'; fit(g, a, b ? 60 : 512, y, n > 2 ? 100 : 124, b ? 600 : 900); if (b) { g.textAlign = 'right'; fit(g, b, 964, y, n > 2 ? 100 : 124, 290); } }); return tex(c, { wrap: false }); }
