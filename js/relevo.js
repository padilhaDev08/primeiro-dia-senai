// Relevo do terreno e superfície das escadas (sem Three.js).
// y = altura do piso em metros (0 = térreo, na altura da Rua Xingu).
// Usado por mapa.js (colisão e rotas), cena.js, detalhes.js, escadas.js e ginasio.js.
import { FOLHAS, ESCADAS, TERRENO } from '../dados/planta.js';

export const Y_INF = -4.4;            // piso inferior (B1, C1, D1)
export const LIMITE_CAMADA = -2.2;    // abaixo disso (ou igual) a célula é da camada -1
export const PASSO_MAX = 0.3;         // desnível máximo que se anda sem escada

/** camada de colisão (0 ou -1) de uma altura */
export const camadaDaAltura = (y) => (y <= LIMITE_CAMADA + 1e-6 ? -1 : 0);

// altura do piso de cada folha da planta
export const Y_FOLHA = {};
for (const [id, f] of Object.entries(FOLHAS)) Y_FOLHA[id] = f.y ?? (f.nivel === -1 ? Y_INF : 0);

/** altura do piso de uma sala (o "y" da sala vale mais que o da folha) */
export const ySala = (s) => s.y ?? Y_FOLHA[s.folha] ?? 0;

export function dentroPoligono(x, z, pol) {
  let d = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [xi, zi] = pol[i], [xj, zj] = pol[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) d = !d;
  }
  return d;
}

// ---------- terreno ----------
const PLATOS = TERRENO?.platos || [];
const RAMPAS = (TERRENO?.rampas || []).map((r) => ({ ...r, anda: r.anda !== false }));
// lista na ordem do arquivo: quem vem depois vale mais
const CAMADAS_TERRENO = [
  ...PLATOS.map((p) => ({ tipo: 'plato', ...p })),
  ...RAMPAS.map((r) => ({ tipo: 'rampa', ...r })),
];

/** altura de uma rampa do terreno no ponto (sem testar o polígono) */
export function alturaRampa(r, x, z) {
  const c = r.eixo === 'x' ? x : z;
  const [c0, y0] = r.de, [c1, y1] = r.ate;
  const t = Math.min(1, Math.max(0, (c - c0) / (c1 - c0 || 1)));
  return y0 + (y1 - y0) * t;
}

/** { y, tipo: null|'plato'|'rampa', anda, nome, rampa } do chão externo em (x, z) */
export function terrenoEm(x, z) {
  let res = { y: 0, tipo: null, anda: true, nome: null, rampa: null };
  for (const c of CAMADAS_TERRENO) {
    if (!dentroPoligono(x, z, c.pol)) continue;
    if (c.tipo === 'plato') res = { y: c.y, tipo: 'plato', anda: true, nome: c.nome, rampa: null };
    else res = { y: alturaRampa(c, x, z), tipo: 'rampa', anda: c.anda, nome: c.nome, rampa: c };
  }
  return res;
}

/** altura do chão externo em (x, z) */
export const alturaTerreno = (x, z) => terrenoEm(x, z).y;

// ---------- escadas ----------
// sobe = direção para onde você olha quando SOBE: N (-z), S (+z), L (+x), O (-x)
export const LANCES = [];
export const PATAMARES = [];
export const ESCADAS_FISICAS = [];
for (const e of ESCADAS) {
  if (!e.trechos) continue;
  const esc = { ...e, lances: [], patamares: [] };
  ESCADAS_FISICAS.push(esc);
  for (const t of e.trechos) {
    const [tipo, ax, az, bx, bz] = t;
    const r = { escada: esc, tipo, x1: Math.min(ax, bx), z1: Math.min(az, bz), x2: Math.max(ax, bx), z2: Math.max(az, bz),
      corrimao: e.corrimao !== false, rampa: !!e.rampa };
    if (tipo === 'lance') {
      r.sobe = t[5]; r.yBaixo = Math.min(t[6], t[7]); r.yAlto = Math.max(t[6], t[7]);
      r.degraus = Math.max(1, e.degraus && e.trechos.filter((q) => q[0] === 'lance').length === 1
        ? e.degraus : Math.round((r.yAlto - r.yBaixo) / 0.183));
      if (e.degraus && e.trechos.filter((q) => q[0] === 'lance').length > 1) {
        // "degraus" da escada inteira: reparte entre os lances pela altura
        const total = e.trechos.filter((q) => q[0] === 'lance').reduce((a, q) => a + Math.abs(q[7] - q[6]), 0) || 1;
        r.degraus = Math.max(1, Math.round((e.degraus * (r.yAlto - r.yBaixo)) / total));
      }
      r.eixo = r.sobe === 'N' || r.sobe === 'S' ? 'z' : 'x';
      LANCES.push(r); esc.lances.push(r);
    } else {
      r.y = t[5];
      PATAMARES.push(r); esc.patamares.push(r);
    }
  }
}

/** altura de um lance no ponto (sem testar o retângulo) */
export function alturaLance(l, x, z) {
  let t;
  if (l.sobe === 'N') t = (l.z2 - z) / (l.z2 - l.z1);
  else if (l.sobe === 'S') t = (z - l.z1) / (l.z2 - l.z1);
  else if (l.sobe === 'L') t = (x - l.x1) / (l.x2 - l.x1);
  else t = (l.x2 - x) / (l.x2 - l.x1);
  t = Math.min(1, Math.max(0, t));
  return l.yBaixo + (l.yAlto - l.yBaixo) * t;
}

const dentroRet = (r, x, z, m = 0) => x >= r.x1 - m && x < r.x2 + m && z >= r.z1 - m && z < r.z2 + m;

/**
 * Superfície de escada em (x, z): { y, escada, trecho } ou null.
 * Se houver mais de uma (escada sobre escada), fica a mais perto de yRef.
 */
export function superficieEscada(x, z, yRef = null) {
  let melhor = null, md = Infinity;
  for (const l of LANCES) {
    if (!dentroRet(l, x, z)) continue;
    const y = alturaLance(l, x, z), d = yRef === null ? -y : Math.abs(y - yRef);
    if (d < md) { md = d; melhor = { y, escada: l.escada, trecho: l }; }
  }
  for (const p of PATAMARES) {
    if (!dentroRet(p, x, z)) continue;
    const d = yRef === null ? -p.y : Math.abs(p.y - yRef);
    if (d < md) { md = d; melhor = { y: p.y, escada: p.escada, trecho: p }; }
  }
  return melhor;
}

/** todas as superfícies de escada em (x, z) */
export function superficiesEscada(x, z) {
  const res = [];
  for (const l of LANCES) if (dentroRet(l, x, z)) res.push({ y: alturaLance(l, x, z), escada: l.escada, trecho: l });
  for (const p of PATAMARES) if (dentroRet(p, x, z)) res.push({ y: p.y, escada: p.escada, trecho: p });
  return res;
}
