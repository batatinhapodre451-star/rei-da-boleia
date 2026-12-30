// Conta, salvamento na nuvem, sala em tempo real e empresa em sociedade.
// Fora do claude.ai (rodando local) cai para o localStorage e o multiplayer fica indisponível.
const LS = { get(k) { try { return JSON.parse(localStorage.getItem('rdb:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('rdb:' + k, JSON.stringify(v)); } catch { } }, del(k) { try { localStorage.removeItem('rdb:' + k); } catch { } } };
const to = (p, ms, d = null) => Promise.race([p, new Promise(r => setTimeout(() => r(d), ms))]);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pinHash(pin, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 120000 }, k, 256)); }
const slug = u => u.trim().toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export class Online {
  constructor() { this.db = null; this.room = null; this.uid = null; this.state = 'conectando'; this.user = null; this.cache = []; this.ready = this.#init(); this.onChat = () => { }; this.peerMap = new Map(); this.timers = {}; }
  async #init() {
    if (!window.claude?.use) { this.state = 'indisponivel'; return; }
    const use = n => claude.use(n).catch(() => null);
    const [db, user] = await Promise.all([to(use('db'), 12000), to(use('user'), 12000)]);
    this.uid = user ? await to(user.id().catch(() => null), 6000) : null; if (db && this.uid) this.db = db;
    use('room').then(room => { if (!room) { this.state = 'indisponivel'; return; } this.room = room; const bad = () => { this.state = 'indisponivel'; };
      room.onConnection(c => { this.state = c ? 'ok' : 'conectando'; }, bad);
      room.on('chat', m => { if (m.sameTab) return; const d = m.data || {}; this.onChat(String(d.n || 'Motorista').slice(0, 24), String(d.t || '').slice(0, 200)); }, bad); });
  }
  get cloud() { return !!this.db; }
  #doc(k) { return this.db.doc(`data/users/${this.uid}/${k}`); }
  async read(k) { if (!this.db) return LS.get(k); const s = await this.#doc(k).get(); return s.exists ? structuredClone(s.data()) : null; }
  async write(k, v) { // um gravador por documento; guarda só o último valor
    const q = this.timers[k] ||= { busy: false, next: undefined }; q.next = v; if (q.busy) return q.p; q.busy = true;
    q.p = (async () => { try { while (q.next !== undefined) { const x = q.next; q.next = undefined; if (this.db) await (x === null ? this.#doc(k).delete() : this.#doc(k).set(JSON.parse(JSON.stringify(x)))); else x === null ? LS.del(k) : LS.set(k, x); } } finally { q.busy = false; } })(); return q.p;
  }
  async register(user, pin) {
    await this.ready; const s = slug(user || ''); if (s.length < 3) throw new Error('O usuário precisa de pelo menos 3 letras ou números'); if (!/^\d{4,6}$/.test(pin)) throw new Error('O PIN precisa ter de 4 a 6 números');
    if (await this.read('conta-' + s)) throw new Error('Esse usuário já existe. Entre com o seu PIN'); const salt = hex(crypto.getRandomValues(new Uint8Array(12)));
    await this.write('conta-' + s, { user: user.trim().slice(0, 24), salt, hash: await pinHash(pin, salt), saves: [], created: Date.now() }); return this.login(user, pin);
  }
  async login(user, pin) {
    await this.ready; const s = slug(user || ''), a = s && await this.read('conta-' + s); if (!a) throw new Error('Usuário não encontrado. Crie uma conta primeiro'); if (await pinHash(String(pin), a.salt) !== a.hash) throw new Error('PIN incorreto');
    this.user = s; this.account = a; this.cache = (await Promise.all(a.saves.map(id => this.read('save-' + id)))).filter(Boolean); return { name: a.user };
  }
  logout() { this.user = null; this.cache = []; }
  async save(c) { const o = JSON.parse(JSON.stringify(c)); o.saved = Date.now(); const i = this.cache.findIndex(s => s.id === o.id); i < 0 ? this.cache.push(o) : this.cache[i] = o; await this.write('save-' + o.id, o); if (!this.account.saves.includes(o.id)) { this.account.saves.push(o.id); await this.write('conta-' + this.user, this.account); } }
  async remove(id) { this.cache = this.cache.filter(s => s.id !== id); this.account.saves = this.account.saves.filter(x => x !== id); await this.write('conta-' + this.user, this.account); await this.write('save-' + id, null); }
  // ---- presença
  presence(p) { this.room?.presence(p).catch(() => { }); }
  peers() { if (!this.room || this.state !== 'ok') return []; return this.room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence?.n).map(p => ({ id: p.peer, at: p.updatedAt, ...p.presence })); }
  chat(name, text) { this.room?.emit('chat', { n: name, t: text }).catch(() => { }); }
  // ---- empresa em sociedade: caixa = capital de cada sócio + soma do que cada um movimentou (cada sócio grava só o próprio documento)
  async companies() { if (!this.db) return []; const q = await this.db.collection('empresas').limit(60).get(); return Promise.all(q.docs.map(async d => { const m = await this.db.collection(`empresas/${d.id}/socios`).get(); return { id: d.id, ...d.data(), members: m.docs.map(x => String(x.data().name || 'Sócio')) }; })); }
  async createCompany(co) { if (!this.db) throw new Error('A empresa em sociedade precisa do jogo aberto pelo link, com a nuvem conectada'); const r = await this.db.collection('empresas').add({ name: co.name, color: co.color, hq: co.hq, motto: co.motto || '' }); return r.id; }
  bindCompany(career, start, onChange) {
    this.unbind?.(); if (!this.db || !career.coop) return; const me = this.db.doc(`empresas/${career.coop}/socios/${career.id}`); career.net ??= career.money - start; let t = 0, busy = false, again = false;
    const push = async () => { if (busy) { again = true; return; } busy = true; try { await me.set({ name: career.name, net: Math.round(career.net), truck: career.truck?.id || '', done: career.done }); } catch { } busy = false; if (again) { again = false; push(); } };
    career.ledger = v => { career.net += v; clearTimeout(t); t = setTimeout(push, 400); }; push();
    this.unbind = this.db.collection(`empresas/${career.coop}/socios`).onSnapshot(s => { let sum = 0; const names = []; let mine = false; for (const d of s.docs) { const v = d.data(); names.push(String(v.name || 'Sócio')); const own = d.id === career.id; mine ||= own; sum += start + (own ? career.net : Number(v.net) || 0); } if (!mine) sum += start + career.net; career.money = sum; career.partners = names; onChange(); }, () => { });
  }
}
