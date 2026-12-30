// Som do jogo, todo sintetizado com WebAudio.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const n0 = (v, d = 0) => typeof v === 'boolean' ? +v : Number.isFinite(v) ? v : d;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const STATIONS = ['Desligado', 'Modão FM', 'Forró da Serra', 'Samba da Estrada', 'Rock Diesel'];
const BASE_RPM = 1000;

export class GameAudio {
  constructor() { this.vol = { master: .8, motor: .8, musica: .6 }; this.station = 0; this.step = 0; this.blinkT = 0; this.revT = 0; this.hornOn = false; }

  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'interactive' }); c.resume?.();
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; to && g.connect(to); return g; };
    const F = (type, f, q, to, gain = 0) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; to && b.connect(to); return b; };
    this.G = G; this.F = F;
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 5; this.out.attack.value = .004; this.out.release.value = .2;
    const pos = G(.72); this.out.connect(pos); pos.connect(c.destination);
    this.master = G(this.vol.master, this.out);
    this.ext = F('lowpass', 18000, .5, this.master);            // tudo que vem de fora da cabine
    this.fx = G(1, this.master); this.fxExt = G(1, this.ext);
    this.motor = G(this.vol.motor, this.ext); this.music = G(this.vol.musica, this.master);
    this.noise = this._noise(3); this._engine(); this._ambient(); this._horn();
    this.radioBus = G(0, F('highpass', 90, .5, F('lowpass', 9500, .5, this.music)));
    // sala curta para o rádio e efeitos
    const d = c.createDelay(.2), fb = G(.28); d.delayTime.value = .083; this.rev = G(.16); this.rev.connect(d); d.connect(fb); fb.connect(d); d.connect(this.radioBus);
    this.timer = setInterval(() => this._tick(), 60);
  }

  _noise(sec) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); let br = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; br = br * .97 + w * .03; d[i] = w * .55 + br * 2.2; }
    const f = 2000; for (let i = 0; i < f; i++) d[d.length - f + i] = d[d.length - f + i] * (1 - i / f) + d[i] * i / f; return b;
  }
  _loop(buf, to, rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * buf.duration); return s; }

  // Ciclos completos de um seis-cilindros (6 explosões a cada 2 voltas), com cilindros desiguais.
  _cycles(kind) {
    const c = this.ctx, sr = c.sampleRate, cyc = 120 / BASE_RPM, N = 12, len = Math.round(cyc * N * sr), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
    const bal = [1, .86, .97, .9, 1.06, .82], per = len / (N * 6);
    for (let k = 0; k < N * 6; k++) {
      const amp = bal[k % 6] * (.92 + Math.random() * .16), t0 = k * per + (Math.random() - .5) * per * .02, L = Math.floor(sr * .11);
      for (let i = 0; i < L; i++) {
        const t = i / sr; let v;
        if (kind === 'body') v = Math.sin(6.283 * (62 * t + 1.1 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 34) + .5 * Math.sin(6.283 * 148 * t) * Math.exp(-t * 52) + .22 * Math.sin(6.283 * 310 * t) * Math.exp(-t * 80);
        else if (kind === 'clack') v = (Math.random() * 2 - 1) * Math.exp(-t * 330) * .9 + (Math.sin(6.283 * 1650 * t) * .3 + Math.sin(6.283 * 2700 * t) * .22) * Math.exp(-t * 260);
        else v = (k % 2 ? .55 : 1) * ((Math.random() * 2 - 1) * .7 + Math.sign(Math.sin(6.283 * 95 * t)) * .8) * Math.exp(-t * 95) * (1 - Math.exp(-t * 3000));
        const j = (Math.floor(t0) + i + len) % len; d[j] += v * amp;
      }
    }
    let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] *= .85 / m; return b;
  }

  _engine() {
    const { G, F, ctx: c } = this, e = this.e = {};
    e.bus = G(0, this.motor); e.tone = F('lowpass', 900, .6, e.bus);
    const res = F('peaking', 118, 1.2, F('peaking', 420, 1.4, e.tone, 5), 6);
    const sh = c.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); } sh.curve = cv; sh.connect(res); e.drive = G(.5, sh);
    e.body = this._loop(this._cycles('body'), e.drive);
    e.clG = G(.12, F('highpass', 700, .5, e.bus)); e.clack = this._loop(this._cycles('clack'), e.clG);
    // harmônicos da ordem de ignição (3ª ordem) e meia ordem
    e.osc = [[.5, 'sine', .05], [1, 'triangle', .3], [1.5, 'sine', .06], [2, 'sawtooth', .06], [3, 'sawtooth', .035]].map(([o, t, g]) => { const s = c.createOscillator(); s.type = t; const gg = G(g, res); s.connect(gg); s.start(); return { s, o, g: gg, b: g }; });
    e.jakeG = G(0, F('peaking', 260, 1, F('lowpass', 2400, .6, this.motor), 7)); e.jake = this._loop(this._cycles('jake'), e.jakeG);
    e.intakeF = F('bandpass', 500, .8, e.bus); e.intakeG = G(0, e.intakeF); this._loop(this.noise, e.intakeG);
    e.turbo = c.createOscillator(); e.turbo2 = c.createOscillator(); e.tG = G(0, this.motor); e.turbo.connect(e.tG); const t2 = G(.35, e.tG); e.turbo2.connect(t2); e.turbo.start(); e.turbo2.start();
    e.tnF = F('bandpass', 4000, 5, this.motor); e.tnG = G(0, e.tnF); this._loop(this.noise, e.tnG, 1.3); e.spool = 0; e.rpm = 0;
  }
  _ambient() {
    const { G, F } = this, a = this.a = {};
    const mk = (type, f, q, rate, to = this.ext) => { const fl = F(type, f, q, to), g = G(0, fl); this._loop(this.noise, g, rate); return { f: fl.frequency, g: g.gain }; };
    a.wind = mk('bandpass', 420, .7, .7); a.gust = mk('bandpass', 700, 2.5, .5); a.tire = mk('lowpass', 420, .6, .6); a.hiss = mk('bandpass', 2600, .6, 1); a.gravel = mk('bandpass', 900, .5, .45);
    a.rain = mk('highpass', 1800, .4, 1.1); a.squeal = mk('bandpass', 1900, 14, .8);
    // pingos na chapa do teto
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * 2.5, c.sampleRate), d = b.getChannelData(0);
    for (let k = 0; k < 520; k++) { const s = Math.floor(Math.random() * (d.length - 1500)), f = 380 + Math.random() * 1500, am = .1 + Math.random() ** 3 * .8; for (let i = 0; i < 1500; i++) { const t = i / c.sampleRate; d[s + i] += (Math.sin(6.283 * f * t) * .6 + (Math.random() - .5) * .6) * Math.exp(-t * 210) * am; } }
    for (let i = 0; i < d.length; i++) d[i] = clamp(d[i], -1, 1); const rf = G(0, this.master); this._loop(b, rf); a.roof = rf.gain;
  }
  _horn() {
    const { G, F, ctx: c } = this; const f = F('lowpass', 2600, .8, F('peaking', 720, 1.2, this.fxExt, 6)); this.hG = G(0, f); this.hOsc = [];
    for (const [n, t, g] of [[185, 'sawtooth', .3], [185.8, 'square', .1], [233, 'sawtooth', .26], [277.5, 'sawtooth', .22]]) { const o = c.createOscillator(); o.type = t; o.frequency.value = n; o.connect(G(g, this.hG)); o.start(); this.hOsc.push([o, n]); }
    const nG = G(.05, this.hG); this._loop(this.noise, nG);
  }

  update(dt, s = {}) {
    if (!this.ctx || !this.e) return; const t = this.ctx.currentTime, e = this.e, a = this.a, set = (p, v, k = .06) => p.setTargetAtTime(n0(v), t, k);
    dt = clamp(n0(dt, .016), 0, .2); const on = !!s.engineOn, rpm = clamp(n0(s.rpm), 0, 3200), load = clamp(n0(s.load)), sp = Math.abs(n0(s.speed)), ret = clamp(n0(s.retarder)), cab = !!s.inCabin, wind = clamp(n0(s.wind), 0, 1.5), rain = clamp(n0(s.rain));
    const run = on ? clamp(rpm / 450) : 0, r = Math.max(120, rpm), rate = r / BASE_RPM, fire = r / 20, h = clamp((rpm - 550) / 1500);
    set(this.ext.frequency, cab ? 1500 : 17000, .12); set(this.fxExt.gain, cab ? .75 : 1);
    set(e.body.playbackRate, rate, .04); set(e.clack.playbackRate, rate, .04); set(e.jake.playbackRate, rate, .04);
    set(e.bus.gain, run * (.36 + .22 * load + .12 * h) * (cab ? 1.15 : 1)); set(e.tone.frequency, 380 + 900 * load + 800 * h + 500 * load * h); set(e.drive.gain, .42 + .75 * load);
    set(e.clG.gain, (.2 - .08 * h) * (1 - load * .25)); for (const o of e.osc) { set(o.s.frequency, fire * o.o, .04); set(o.g.gain, o.b * (.45 + .75 * load + .3 * h)); }
    set(e.jakeG.gain, run * ret * clamp((rpm - 800) / 700) * .85, .05);
    set(e.intakeG.gain, .05 + .3 * load * h + .05 * h); set(e.intakeF.frequency, 260 + rpm * .35);
    e.spool += ((on ? clamp(load * .75 + .25 * h) * clamp((rpm - 700) / 800) : 0) - e.spool) * (1 - Math.exp(-dt * (load > e.spool ? .9 : .7)));
    e.off = load < .1 ? (e.off || 0) + dt : 0; const tb = n0(s.turbo, 1); // alívio da turbina só quando o motorista tira o pé, nunca na troca de marcha
    if (e.spool > .5 && e.off > .7 && !e.bov) { e.bov = 1; this._nz(.3, 'bandpass', 1700, 700, 1, .05 * tb, this.motor); } if (load > .4) e.bov = 0;
    const tf = 1300 + 1900 * e.spool + rpm * .2; set(e.turbo.frequency, tf); set(e.turbo2.frequency, tf * 1.51); set(e.tG.gain, run * e.spool * e.spool * .006 * tb); set(e.tnF.frequency, tf * .8); set(e.tnG.gain, run * e.spool * .05 * tb);

    const v = clamp(sp / 28, 0, 1.4), offs = s.surf === undefined || s.surf === null ? 0 : typeof s.surf === 'number' ? clamp(s.surf) : /asf|road|estr|pista|conc/i.test(s.surf) ? 0 : 1;
    const lf = .7 + .3 * Math.sin(t * .9) + .25 * Math.sin(t * 2.3 + 1);
    set(a.wind.g, v * v * .32 + wind * .1, .15); set(a.wind.f, 300 + v * 520 + wind * 160 * lf, .2); set(a.gust.g, wind * lf * .2, .2); set(a.gust.f, 480 + 420 * lf, .3);
    set(a.tire.g, clamp(v * 1.6) * .3 * (1 - offs * .5), .1); set(a.tire.f, 160 + v * 420, .1); set(a.hiss.g, v * (.035 + clamp(rain * 2) * .2), .1); set(a.gravel.g, offs * clamp(v * 3) * .55, .08);
    set(a.rain.g, Math.sqrt(rain) * (cab ? .1 : .2), .3); set(a.roof, cab ? Math.sqrt(rain) * .4 : rain * .05, .3);
    const br = clamp(n0(s.brake)); set(a.squeal.g, br > .15 && sp > .4 && sp < 6 ? br * .1 * (1 - sp / 6) : 0, .05);
    if (this.pb > .4 && br < .1 && this.t0br > .4) this._nz(.45, 'highpass', 3200, 1700, .7, .13, this.fxExt); this.t0br = br > .3 ? (this.t0br || 0) + dt : 0; this.pb = Math.max(br, (this.pb || 0) - dt * 8);

    if (s.blinker) { this.blinkT -= dt; if (this.blinkT <= 0) { this.blinkT += .38; if (this.blinkT < 0) this.blinkT = .38; this.tk = !this.tk; this._tick2(this.tk ? 1900 : 1350, cab ? .16 : .04); } } else this.blinkT = 0;
    if (s.reverse) { this.revT -= dt; if (this.revT <= 0) { this.revT = 1; this._tone(1150, .45, 'square', .045, this.fxExt); } } else this.revT = 0;
    if (this.radioBus) set(this.music.gain, this.vol.musica * (cab ? 1 : .25), .15);
  }

  // blocos de efeito
  _env(g, t, peak, dur, atk = .005) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(dur, atk + .01)); }
  _tone(f, dur, type = 'sine', peak = .2, to = this.fx, t = this.ctx.currentTime, f2, atk) { const o = this.ctx.createOscillator(), g = this.G(0, to); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); this._env(g, t, peak, dur, atk); o.connect(g); o.start(t); o.stop(t + dur + .03); o.onended = () => g.disconnect(); return o; }
  _nz(dur, type, f, f2, q, peak, to = this.fx, t = this.ctx.currentTime, atk) { const s = this.ctx.createBufferSource(), g = this.G(0, to), b = this.F(type, f, q, g); s.buffer = this.noise; s.loop = true; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); this._env(g, t, peak, dur, atk); s.connect(b); s.start(t, Math.random() * 2); s.stop(t + dur + .03); s.onended = () => { b.disconnect(); g.disconnect(); }; }
  _tick2(f, v) { this._nz(.025, 'bandpass', f, 0, 3, v * 2.5); this._tone(f * .5, .02, 'sine', v * .6); }

  horn(on) {
    if (!this.ctx) return; const t = this.ctx.currentTime; on = !!on; if (on === this.hornOn) return; this.hornOn = on;
    this.hG.gain.cancelScheduledValues(t); this.hG.gain.setTargetAtTime(on ? .55 : 0, t, on ? .025 : .05);
    if (on) for (const [o, n] of this.hOsc) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(n * .93, t); o.frequency.exponentialRampToValueAtTime(n, t + .12); }
    else this._nz(.18, 'highpass', 2500, 1500, .7, .05, this.fxExt);
  }
  play(name, arg) {
    if (!this.ctx) return; const t = this.ctx.currentTime, X = this.fxExt;
    switch (name) {
      case 'horn': return this.horn(arg !== false);
      case 'air': this._nz(.75, 'highpass', 4200, 1400, .8, .3, X, t, .01); this._nz(.12, 'bandpass', 900, 500, 1, .3, X); break;
      case 'gear': if (t - (this.gearT ?? -9) < .7) break; this.gearT = t; this._tone(92, .1, 'sine', .16, X, t, 58, .012); this._nz(.05, 'lowpass', 620, 300, .7, .12, X, t, .008); break;
      case 'crash': this._nz(.7, 'lowpass', 3200, 160, .8, 1, X); this._tone(85, .45, 'sine', .9, X, t, 32); for (const f of [312, 497, 863, 1420]) this._tone(f * (.95 + Math.random() * .1), .5 + Math.random() * .4, 'triangle', .13, X); for (let i = 0; i < 7; i++) this._nz(.09, 'bandpass', 3500 + Math.random() * 3500, 0, 8, .3, X, t + .1 + Math.random() * .6); break;
      case 'coin': this._tone(1319, .09, 'triangle', .22); this._tone(1760, .42, 'triangle', .24, this.fx, t + .08); this._tone(3520, .3, 'sine', .06, this.fx, t + .08); break;
      case 'click': this._tick2(2100, .13); break;
      case 'thunder': { const v = clamp(n0(arg, 1), .2, 1); this._nz(.35, 'bandpass', 2400, 500, .6, .7 * v * v, X); for (let i = 0; i < 6; i++) this._nz(1.2 + Math.random() * 1.8, 'lowpass', 240 + Math.random() * 200, 55, .7, (.9 - i * .11) * v, X, t + i * .38 + Math.random() * .25, .06); this._tone(48, 2.6, 'sine', .4 * v, X, t, 28, .1); break; }
      case 'hook': this._tone(95, .25, 'sine', .7, X, t, 45); this._nz(.12, 'bandpass', 1100, 500, 2, .8, X); this._tone(640, .3, 'triangle', .16, X, t + .02); this._nz(.07, 'bandpass', 2300, 0, 4, .6, X, t + .24); this._nz(.5, 'highpass', 3500, 2000, .7, .12, X, t + .4); break;
      case 'refuel': this._tick2(900, .3); this._nz(2.6, 'bandpass', 620, 950, 2.2, .3, this.fx, t + .08, .25); for (let i = 0; i < 20; i++) this._tone(260 + Math.random() * 280, .08, 'sine', .07, this.fx, t + .3 + i * .11, 520 + Math.random() * 200); this._tone(98, 2.5, 'sawtooth', .03, this.fx, t + .1, 98, .1); this._tick2(1300, .3); break;
      case 'toll': this._tone(988, .13, 'square', .08); this._tone(1319, .22, 'square', .08, this.fx, t + .15); this._tone(120, .7, 'sawtooth', .04, this.fx, t + .45, 150, .05); break;
    }
  }
  setVolume({ master, motor, musica } = {}) {
    if (master !== undefined) this.vol.master = clamp(n0(master)); if (motor !== undefined) this.vol.motor = clamp(n0(motor)); if (musica !== undefined) this.vol.musica = clamp(n0(musica));
    if (this.ctx) { const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(this.vol.master, t, .05); this.motor.gain.setTargetAtTime(this.vol.motor, t, .05); this.music.gain.setTargetAtTime(this.vol.musica, t, .05); }
  }

  // ---------- rádio ----------
  /** radio() devolve a estação atual; radio(true) avança; radio(-1) volta. */
  radio(next) {
    if (next) {
      this.station = (this.station + (next === -1 ? -1 : 1) + STATIONS.length) % STATIONS.length; this.step = 0; this.song = null;
      if (this.ctx) { const t = this.ctx.currentTime, g = this.radioBus.gain; this.nextT = t + .3; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .03); if (this.station) { this._nz(.28, 'bandpass', 1800, 3200, .8, .05, this.music); g.setTargetAtTime(1.5, t + .27, .02); } }
    }
    return STATIONS[this.station];
  }
  _song() {
    const R = n => Math.floor(Math.random() * n), pick = a => a[R(a.length)], S = this.station;
    // graus: [semitom, menor?]
    const P = { I: [0, 0], ii: [2, 1], iii: [4, 1], IV: [5, 0], V: [7, 0], vi: [9, 1], bVII: [10, 0], VI7: [9, 0], i: [0, 1], iv: [5, 1], bVI: [8, 0], bIII: [3, 0] };
    const prog = { 1: [['I', 'V', 'vi', 'IV', 'I', 'V', 'IV', 'V'], ['IV', 'V', 'I', 'vi', 'ii', 'V', 'I', 'I']], 2: [['I', 'I', 'bVII', 'bVII', 'IV', 'IV', 'I', 'I'], ['IV', 'I', 'V', 'I', 'IV', 'I', 'V', 'I']], 3: [['I', 'VI7', 'ii', 'V', 'I', 'VI7', 'ii', 'V'], ['IV', 'V', 'iii', 'VI7', 'ii', 'V', 'I', 'V']], 4: [['i', 'i', 'bVI', 'bVII', 'i', 'i', 'bIII', 'bVII'], ['bVI', 'bVII', 'i', 'i', 'bVI', 'bVII', 'bIII', 'V']] }[S];
    const bpm = { 1: 84 + R(14), 2: 104 + R(14), 3: 94 + R(10), 4: 122 + R(22) }[S], key = pick([0, 2, 4, 5, 7, 9]), scale = S === 4 ? [0, 3, 5, 7, 10] : S === 2 ? [0, 2, 4, 6, 7, 9, 10] : [0, 2, 4, 5, 7, 9, 11];
    const rhythms = { 1: ['x...x.x.x...x...', 'x..x..x.x.......', '....x.x.x.x.x...'], 2: ['x.xxx.x.x.xxx.x.', 'x..xx.x.xx.x....', '..x.x.xxx..xx...'], 3: ['x..x..x...x.x...', '..x.x..x..x..x..', 'x.x..x.xx.......'], 4: ['x..xx.x.x..x....', 'x.x.xx..x.x.x...', 'x.......x..xx.x.'] }[S];
    const mel = () => { let d = scale.length + R(4); const cells = [pick(rhythms), pick(rhythms)]; return Array.from({ length: 8 }, (_, b) => Array.from(cells[b === 7 ? 1 : b % 2], (c, i) => { if (c !== 'x') return null; d = clamp(d + pick([-2, -1, -1, 1, 1, 2, 0]), 2, scale.length * 2 - 1); return { d, strong: i % 8 === 0 }; })); };
    return { S, bpm, key, scale, bars: [prog[0], prog[0], prog[1], prog[0]].map(p => p.map(k => P[k])), mel: [null, mel(), mel(), null], len: 4 * 8 * 16 };
  }
  _tick() {
    if (!this.ctx || !this.station || this.ctx.state !== 'running') return; const t = this.ctx.currentTime; if (!this.song) { this.song = this._song(); this.step = 0; }
    if (!(this.nextT > t - .3)) this.nextT = t + .05;
    while (this.nextT < t + .22) { const s = this.song, st = 60 / s.bpm / 4, sw = (this.step % 2) * st * (s.S === 3 ? .12 : s.S === 2 ? .1 : 0); this._play(s, this.step, this.nextT + sw, st); this.nextT += st; if (++this.step >= s.len * 2) { this.song = null; this.nextT += 1.2; break; } }
  }
  _note(m, t, d, o) { // {type,v,lp,atk,det,rev}
    const c = this.ctx, g = this.G(0, this.radioBus), f = this.F('lowpass', o.lp || 4000, .7, g), v = o.v || .1; if (o.rev !== 0) g.connect(this.rev);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.atk || .005)); if (o.pluck) { g.gain.exponentialRampToValueAtTime(.0005, t + d); f.frequency.setValueAtTime(o.lp || 4000, t); f.frequency.exponentialRampToValueAtTime(400, t + d); } else { g.gain.setValueAtTime(v, t + Math.max(d - .04, .02)); g.gain.linearRampToValueAtTime(0, t + d + .03); }
    const dets = o.det ? [-o.det, o.det] : [0]; dets.forEach((dt, i) => { const s = c.createOscillator(); s.type = o.type || 'sawtooth'; s.frequency.value = hz(m); s.detune.value = dt; if (o.vib) { const l = c.createOscillator(), lg = this.G(o.vib, s.detune); l.frequency.value = 5.4; l.connect(lg); l.start(t + .12); l.stop(t + d + .05); } s.connect(f); s.start(t); s.stop(t + d + .06); if (!i) s.onended = () => { f.disconnect(); g.disconnect(); }; });
  }
  _drum(k, t, v = 1) {
    const B = this.radioBus;
    if (k === 'k') { this._tone(125, .2, 'sine', .55 * v, B, t, 42); this._nz(.012, 'highpass', 1500, 0, .7, .1 * v, B, t); }
    else if (k === 's') { this._nz(.16, 'highpass', 1400, 0, .6, .3 * v, B, t); this._tone(190, .1, 'triangle', .25 * v, B, t, 130); }
    else if (k === 'h') this._nz(.045, 'highpass', 7500, 0, .7, .13 * v, B, t); else if (k === 'c') this._nz(1.1, 'highpass', 5000, 0, .5, .18 * v, B, t);
    else if (k === 'z') { this._tone(92, .28, 'sine', .6 * v, B, t, 58); this._nz(.03, 'lowpass', 900, 0, .7, .3 * v, B, t); } else if (k === 'b') this._nz(.05, 'bandpass', 1900, 0, 1.2, .3 * v, B, t);
    else if (k === 'T' || k === 't') { const d = k === 'T' ? .3 : .06; this._tone(4150, d, 'sine', .035 * v, B, t); this._tone(6480, d, 'sine', .03 * v, B, t); }
    else if (k === 'S') this._tone(v > .8 ? 64 : 82, .38, 'sine', .55, B, t, 52); else if (k === 'm') { this._tone(780, .04, 'triangle', .16 * v, B, t, 620); this._nz(.03, 'bandpass', 3200, 0, 2, .14 * v, B, t); }
    else if (k === 'j') { this._nz(.05, 'highpass', 6200, 0, .8, .1 * v, B, t); this._nz(.03, 'bandpass', 500, 0, 1, .12 * v, B, t); }
  }
  _play(s, step, t, st) {
    const i = step % 16, bar = Math.floor(step / 16), sec = Math.floor(bar / 8) % 4, b = bar % 8, ch = s.bars[sec][b], root = 48 + s.key + ch[0], third = ch[1] ? 3 : 4, tri = [root, root + third, root + 7, root + 12], low = root - 12 - (s.key + ch[0] > 9 ? 12 : 0), H = p => p[i] === 'x';
    const intro = bar < 4, fill = b === 7 && i >= 12, m = s.mel[sec] || (sec === 3 ? s.mel[1] : null), nt = m && m[b][i], n = s.scale.length;
    let pitch = 0, dur = 0; const deg = d => 60 + s.key + s.scale[((d % n) + n) % n] + 12 * Math.floor(d / n) - 12;
    if (nt) { pitch = deg(nt.d); if (nt.strong) { let best = 99, bp = pitch; for (const c of tri) for (const o of [0, 12, 24]) if (Math.abs(c + o - pitch) < best) { best = Math.abs(c + o - pitch); bp = c + o; } pitch = bp; } let l = 1; while (i + l < 16 && !m[b][i + l]) l++; dur = Math.min(l, 6) * st * .94; }
    if (s.S === 1) { // violão dedilhado, sanfona, melodia em terças
      const arp = [0, -1, 2, -1, 1, -1, 3, -1, 2, -1, 1, -1, 3, -1, 2, -1][i]; if (arp >= 0) this._note(tri[arp] + 12, t, .7, { type: 'triangle', v: .13, lp: 3600, pluck: 1 }); if (i % 8 === 4) tri.forEach((x, k) => this._note(x + 12, t + k * .012, .4, { v: .028, lp: 3200, pluck: 1 }));
      if (i === 0 || i === 8 || i === 14) this._note(i === 8 ? low + 7 : low, t, i === 14 ? st * 2 : st * 5, { type: 'triangle', v: .26, lp: 700, rev: 0 });
      if (!intro) { if (i === 0 || i === 7 || i === 8) this._drum('k', t, .8); if (i === 4 || i === 12) this._drum('s', t, .5); if (i % 2 === 0) this._drum('h', t, .6); }
      if (i === 0) tri.slice(0, 3).forEach(x => this._note(x + 12, t, st * 15, { type: 'square', v: .013, lp: 1700, det: 7, atk: .12 }));
      if (nt) { this._note(pitch + 12, t, dur, { v: .06, lp: 2700, det: 6, atk: .03, vib: 9 }); this._note(pitch + (ch[1] ? 15 : 16), t, dur, { v: .035, lp: 2300, det: 6, atk: .03, vib: 9 }); }
    } else if (s.S === 2) { // zabumba, triângulo, sanfona
      if (H('x..x........x...')) this._drum('z', t, i ? .85 : 1); if (H('......x...x.....')) this._drum('b', t, .9); this._drum(i % 4 === 2 ? 'T' : 't', t, i % 4 === 2 ? 1 : .6);
      if (H('x..x..x.x..x..x.')) this._note([low, low + 7, low + 12][(i / 3 | 0) % 3], t, st * 2, { type: 'triangle', v: .26, lp: 800, rev: 0 });
      if (H('..x..x....x..x..')) tri.slice(0, 3).forEach(x => this._note(x + 12, t, st * .9, { type: 'square', v: .028, lp: 2600, det: 9, atk: .01 }));
      if (nt) { this._note(pitch + 12, t, dur, { v: .055, lp: 4200, det: 10, atk: .012 }); this._note(pitch + 24, t, dur, { type: 'square', v: .018, lp: 5000, det: 8, atk: .012 }); } else if (intro && i % 2 === 0) this._note(tri[[0, 1, 2, 3, 2, 1, 2, 1][i / 2]] + 12, t, st * 1.6, { v: .045, lp: 3800, det: 10 });
    } else if (s.S === 3) { // surdo, tamborim, pandeiro, cavaquinho, violão de sete
      if (i === 0) this._drum('S', t, .5); if (i === 8) this._drum('S', t, 1); if (i === 4 || i === 12) this._drum('S', t, i === 4 ? .5 : 1); if (H('x.x.xx.x.x.xx.x.')) this._drum('m', t, .9); this._drum('j', t, i % 4 === 0 ? 1 : i % 4 === 3 ? .8 : .45);
      if (H('x..x..x.x..x.x..')) [...tri.slice(0, 3), root + (ch[1] ? 10 : 9)].forEach((x, k) => this._note(x + 24, t + k * .006, .16, { v: .035, lp: 5200, pluck: 1 }));
      const w = [0, , , 7, , , 12, , 7, , , 4, , , 5, ,][i]; if (w !== undefined) this._note(low + 12 + (w === 4 ? third : w), t, st * 2.6, { type: 'triangle', v: .2, lp: 1100, pluck: 1, rev: 0 });
      if (nt) this._note(pitch + 12, t, dur, { type: 'triangle', v: .15, lp: 3000, atk: .025, vib: 14 });
    } else { // rock
      if (fill) this._drum('s', t, .5 + (i - 12) * .15); else { if (H('x.....x.x.x.....')) this._drum('k', t); if (i === 4 || i === 12) this._drum('s', t); if (i % 2 === 0) this._drum('h', t, i % 4 ? .6 : 1); } if (step && b === 0 && i === 0) this._drum('c', t);
      const hit = sec === 2 ? i === 0 || i === 8 : H('x.xx..x.x.xx.xx.'); if (i % 2 === 0) this._note(low, t, st * 1.8, { v: .15, lp: 750, rev: 0 });
      if (hit) { const d = sec === 2 ? st * 7.5 : st * (i === 6 ? 2 : .9); [root - 12, root - 5, root].forEach(x => this._note(x, t, d, { v: .06, lp: sec === 2 ? 2800 : 2000, det: 11 })); }
      if (nt) this._note(pitch + 12, t, dur, { type: 'square', v: .06, lp: 3400, det: 5, atk: .01, vib: 18 });
    }
  }
  stop() { clearInterval(this.timer); this.timer = null; const c = this.ctx; this.ctx = this.e = null; this.station = 0; this.song = null; this.hornOn = false; c?.close?.(); }
}
