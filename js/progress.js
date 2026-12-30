// Progressão do motorista e da empresa: habilidades, cansaço, funcionários, garagens e conquistas. Só regras, sem tela.
import { rng } from './network.js';
export const SKILLS = [
  { id: 'longa', name: 'Longa distância', desc: '+4% no frete acima de 700 km por ponto' },
  { id: 'valiosa', name: 'Carga valiosa', desc: '+12% no limite da seguradora por ponto' },
  { id: 'fragil', name: 'Carga frágil', desc: 'Libera fretes frágeis e reduz a avaria em 8% por ponto' },
  { id: 'urgente', name: 'Entrega urgente', desc: 'Libera fretes urgentes e paga 3% a mais neles por ponto' },
  { id: 'eco', name: 'Direção econômica', desc: '-3% de diesel por ponto' },
  { id: 'folego', name: 'Fôlego de estrada', desc: 'Cansa 8% mais devagar por ponto' },
];
export const SKILL_MAX = 5, AWAKE = 14, GARAGE_PRICE = 90000, SLOTS = 2, HIRE = 2500;
export const salary = s => 260 + s * 90;
const NAMES = ['Tonho', 'Cida', 'Juvenal', 'Marlene', 'Baiano', 'Neide', 'Gaúcho', 'Rosângela', 'Tião', 'Lourdes', 'Zeca', 'Ivone', 'Mineiro', 'Dalva', 'Wando', 'Sueli', 'Carlão', 'Nair', 'Pernambuco', 'Elza'], LAST = ['da Serra', 'Pé de Boi', 'Batista', 'do Sul', 'Moreira', 'Estradeiro', 'Lima', 'Ferraz', 'Boa Viagem', 'Nogueira'];
export function candidates(c) { const R = rng((c.seed ^ Math.imul(c.day, 7919)) | 0), o = []; for (let i = 0; i < 4; i++) { const skill = 1 + (R() * Math.min(5, 1 + c.level / 3) | 0); o.push({ id: c.day + '-' + i, name: NAMES[R() * NAMES.length | 0] + ' ' + LAST[R() * LAST.length | 0], skill, salary: salary(skill), price: HIRE * skill }); } return o.filter(x => !(c.staff || []).some(s => s.id === x.id)); }
// lucro bruto de um dia de um funcionário: caminhão melhor e motorista melhor rendem mais
export const dayGross = (price, skill) => (500 + Math.sqrt(price) * 5.6) * (.76 + skill * .08);
export const ACH = [
  { id: 'primeira', name: 'Primeira viagem', desc: 'Entregue um frete', n: c => [c.st.entregas, 1] },
  { id: 'dez', name: 'Pegou o jeito', desc: 'Entregue 10 fretes', n: c => [c.st.entregas, 10] }, { id: 'cinquenta', name: 'Cascudo', desc: 'Entregue 50 fretes', n: c => [c.st.entregas, 50] },
  { id: 'perfeita', name: 'Sem um arranhão', desc: '5 entregas com nota máxima', n: c => [c.st.perfeitas, 5] }, { id: 'doca', name: 'Olho no retrovisor', desc: 'Acerte a doca de ré 10 vezes', n: c => [c.st.docas, 10] },
  { id: 'mil', name: 'Mil quilômetros', desc: 'Rode 1.000 km', n: c => [c.km, 1000] }, { id: 'dezmil', name: 'Estradeiro', desc: 'Rode 10.000 km', n: c => [c.km, 10000] },
  { id: 'cidades', name: 'Conhece o trecho', desc: 'Entregue em 8 cidades diferentes', n: c => [c.st.cidades.length, 8] }, { id: 'todas', name: 'Do Recife a Santiago', desc: 'Entregue nas 18 cidades', n: c => [c.st.cidades.length, 18] },
  { id: 'fora', name: 'Passaporte carimbado', desc: 'Entregue na Argentina ou no Chile', n: c => [['bue', 'mendoza', 'stgo'].filter(x => c.st.cidades.includes(x)).length, 1] }, { id: 'andes', name: 'Travessia dos Andes', desc: 'Entregue em Santiago', n: c => [c.st.cidades.includes('stgo') ? 1 : 0, 1] },
  { id: 'chuva', name: 'Pé leve no molhado', desc: 'Rode 500 km com chuva', n: c => [c.st.chuva, 500] }, { id: 'noite', name: 'Coruja', desc: 'Rode 1.000 km à noite', n: c => [c.st.noite, 1000] },
  { id: 'chefe', name: 'Patrão', desc: 'Contrate um funcionário', n: c => [c.staff.length, 1] }, { id: 'frota', name: 'Frota de respeito', desc: 'Tenha 5 caminhões', n: c => [c.trucks.length, 5] },
  { id: 'filial', name: 'Filial aberta', desc: 'Tenha garagem em 3 cidades', n: c => [c.garages.length, 3] }, { id: 'milhao', name: 'Primeiro milhão', desc: 'Junte R$ 1.000.000 em caixa', n: c => [c.money, 1e6] },
];
export const defaults = c => { c.sk ||= {}; c.staff ||= []; c.garages ||= [c.company?.hq || c.city]; c.ach ||= []; c.st = { entregas: c.done || 0, perfeitas: 0, docas: 0, cidades: [], chuva: 0, noite: 0, multas: 0, ...(c.st || {}) }; c.awake ??= 0; c.paidDay ??= c.day; };
