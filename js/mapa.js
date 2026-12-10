// Grade da escola: rasteriza dados/planta.js em células, gera paredes,
// colisão e rotas (A*). Não depende de Three.js.
//
// Um mundo só, com relevo: cada célula tem a altura do piso (alt). Há duas
// camadas de colisão: 0 (térreo, y > -2,2) e -1 (piso inferior, y <= -2,2).
// As escadas são rampas de verdade; onde uma escada (ou rampa do terreno)
// cruza a altura -2,2 nasce um "portal" entre as duas camadas.
import {
  CELULA as C, MUNDO, FOLHAS, SALAS, PORTAS, ESCADAS, LOTE, CALCADA, TIPOS, NIVEIS,
} from '../dados/planta.js';
import {
  terrenoEm, alturaTerreno, superficieEscada, alturaLance, LANCES, PATAMARES, ySala, Y_FOLHA,
  camadaDaAltura, Y_INF, PASSO_MAX, dentroPoligono,
} from './relevo.js';

export { C as CELULA, NIVEIS };
export const W = Math.ceil(MUNDO.largura / C);
export const H = Math.ceil(MUNDO.profundidade / C);
export const N = W * H;
export const LISTA_NIVEIS = [0, -1];
const LI = new Map(LISTA_NIVEIS.map((n, i) => [n, i]));
const outra = (n) => (n === 0 ? -1 : 0);
/** altura de referência de cada camada (paredes, rótulos) */
export const Y_CAMADA = { 0: 0, '-1': Y_INF };

// Tipos de aresta (parede entre duas células)
export const ARESTA = { LIVRE: 0, PAREDE: 1, GRADE: 2, INVISIVEL: 3 };

export function paraMundo(folha, px, py) {
  const f = FOLHAS[folha];
  if (f.rot === 90) return { x: f.wx - (py - f.ay) * f.s, z: f.wz + (px - f.ax) * f.s };
  return { x: f.wx + (px - f.ax) * f.s, z: f.wz + (py - f.ay) * f.s };
}

function retMundo(folha, r) {
  const a = paraMundo(folha, r[0], r[1]), b = paraMundo(folha, r[2], r[3]);
  return { x1: Math.min(a.x, b.x), z1: Math.min(a.z, b.z), x2: Math.max(a.x, b.x), z2: Math.max(a.z, b.z) };
}

// ---------- salas ----------
export const salas = SALAS.map((s, i) => {
  const t = TIPOS[s.tipo];
  const y = ySala(s);
  return {
    ...s,
    idx: i + 1,
    y,
    nivel: camadaDaAltura(y),
    bloco: s.bloco || FOLHAS[s.folha].bloco,
    cor: s.cor || t.cor,
    rotuloTipo: t.rotulo,
    aberto: s.aberto ?? !!t.aberto,
    externo: s.externo ?? !!t.externo,
    listar: !!s.nome && (s.listar ?? !t.oculto),
    rets: s.r.map((r) => retMundo(s.folha, r)),
  };
});
export const salaPorId = new Map(salas.map((s) => [s.id, s]));
export const salaPorIdx = (v) => (v > 0 ? salas[v - 1] : null);

// trechos de escada numerados (lances e patamares)
export const TRECHOS = [...LANCES, ...PATAMARES];

// ---------- níveis ----------
class Nivel {
  constructor(n) {
    this.n = n;
    this.sala = new Int16Array(N).fill(-1); // -1 nada, 0 pátio, >0 sala
    this.alt = new Float32Array(N).fill(Y_CAMADA[n]); // altura do piso
    this.anda = new Uint8Array(N);
    this.esc = new Uint8Array(N);           // 1 degrau/rampa de escada, 2 rampa do terreno
    this.trecho = new Int16Array(N);        // índice+1 em TRECHOS
    this.vao = new Uint8Array(N);           // sala existe, mas o piso está na outra camada (vão da escada)
    this.bloq = new Uint8Array(N);          // chão que não se anda (barranco)
    this.eV = new Uint8Array((W + 1) * H);  // aresta vertical em x=i*C, linha j
    this.eH = new Uint8Array(W * (H + 1));  // aresta horizontal em z=j*C, coluna i
    this.folga = new Uint8Array(N);         // distância (em células) até parede, máx 3
    this.aberturas = [];                    // arestas de parede abertas por portas
  }
}
export const niveis = {};
export const relatorioPortas = [];   // para conferência (testes)
export const portais = [];           // ligações entre as camadas: { de:{nivel,k}, para:{nivel,k} }
export const avisos = [];            // conferências da planta (escadas que não encostam no piso etc.)
for (const n of LISTA_NIVEIS) niveis[n] = new Nivel(n);

const idxCel = (i, j) => i + j * W;
export const celulaDe = (x, z) => [Math.floor(x / C), Math.floor(z / C)];
export const dentro = (i, j) => i >= 0 && j >= 0 && i < W && j < H;
export const centro = (k) => ({ x: ((k % W) + 0.5) * C, z: (Math.floor(k / W) + 0.5) * C });

function lerAresta(L, o, i, j) { return o === 'v' ? L.eV[i + j * (W + 1)] : L.eH[i + j * W]; }
function porAresta(L, o, i, j, v) { if (o === 'v') L.eV[i + j * (W + 1)] = v; else L.eH[i + j * W] = v; }
/** percorre as arestas internas: fn(o, i, j, p, q) com p e q as células dos dois lados */
function cadaAresta(fn) {
  for (let j = 0; j < H; j++) for (let i = 1; i < W; i++) fn('v', i, j, idxCel(i - 1, j), idxCel(i, j));
  for (let j = 1; j < H; j++) for (let i = 0; i < W; i++) fn('h', i, j, idxCel(i, j - 1), idxCel(i, j));
}

/** a sala da escada (a ou b) que fica na camada n */
function salaDaEscada(e, n) {
  const cands = [e.a, e.b].map((id) => salaPorId.get(id)).filter(Boolean);
  return (cands.find((s) => s.nivel === n) || cands[0])?.idx || 0;
}

/** lance ou patamar que liga esta célula ao piso ao lado, na direção da aresta */
function pontaDeEscada(L, k, o) {
  if (L.esc[k] !== 1) return 0;
  const t = TRECHOS[L.trecho[k] - 1];
  if (!t) return 0;
  if (t.tipo === 'patamar') return 2;
  return (t.eixo === 'x') === (o === 'v') ? 1 : 0;
}

function construir() {
  const L0 = niveis[0], L1 = niveis[-1];
  const baixo = new Uint8Array(N);   // pátio de baixo (no térreo fica "pátio provisório" até tapar as frestas)
  // 1) pátio: a altura vem do relevo; abaixo de -2,2 ele é da camada de baixo
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) * C, z = (j + 0.5) * C, k = idxCel(i, j);
    const t = terrenoEm(x, z);
    const noLote = dentroPoligono(x, z, LOTE) || (x >= CALCADA[0] && x <= CALCADA[2] && z >= CALCADA[1] && z <= CALCADA[3]);
    if (!noLote) { L0.alt[k] = t.y; continue; }
    const L = niveis[camadaDaAltura(t.y)];
    L.sala[k] = 0; L.alt[k] = t.y;
    if (L === L1) { baixo[k] = 1; L0.sala[k] = 0; }
    if (t.tipo === 'rampa') { if (t.anda) L.esc[k] = 2; else L.bloq[k] = 1; }
  }
  // 2) salas (cada uma na camada da sua altura)
  for (const s of salas) {
    const L = niveis[s.nivel];
    for (const r of s.rets) {
      const i1 = Math.max(0, Math.ceil(r.x1 / C - 0.5)), i2 = Math.min(W - 1, Math.floor(r.x2 / C - 0.5));
      const j1 = Math.max(0, Math.ceil(r.z1 / C - 0.5)), j2 = Math.min(H - 1, Math.floor(r.z2 / C - 0.5));
      for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) {
        const k = idxCel(i, j);
        L.sala[k] = s.idx; L.esc[k] = 0; L.bloq[k] = 0;
      }
    }
  }
  // 3) sobras da medição (o pátio de baixo nunca é tapado: no térreo ele é "nada")
  preencherBuracos(L0, 0);
  for (let k = 0; k < N; k++) if (baixo[k] && L0.sala[k] === 0) L0.sala[k] = -1;   // o pátio de baixo não é do térreo
  preencherBuracos(L1, -1);
  preencherBuracos(L1, 0);
  // 4) pátio do térreo em cima de uma sala de baixo: vira laje (não se anda). Uma faixa
  //    estreita (até 1,2 m) entre o prédio de cima e a sala de baixo vira parte do prédio.
  {
    const antes = new Int16Array(L0.sala);
    const sobre = (k) => antes[k] === 0 && L1.sala[k] > 0;
    const predioCima = (k) => antes[k] > 0 && !salas[antes[k] - 1].externo && salas[antes[k] - 1].tipo !== 'vazio';
    const LIM = 3;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = idxCel(i, j);
      if (!sobre(k)) continue;
      let dono = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let s = 1, achou = 0;
        for (; s <= LIM; s++) {
          const ii = i + di * s, jj = j + dj * s; if (!dentro(ii, jj)) break;
          const k2 = idxCel(ii, jj);
          if (predioCima(k2)) { achou = antes[k2]; break; }
          if (!sobre(k2)) break;
        }
        if (!achou) continue;
        let o = 0;
        for (let t = 1; t <= LIM; t++) { const ii = i - di * t, jj = j - dj * t; if (!dentro(ii, jj) || !sobre(idxCel(ii, jj))) break; o++; }
        if (s + o <= LIM) { dono = achou; break; }
      }
      const v1 = L1.sala[k];
      if (dono) L0.sala[k] = dono;
      else if (salas[v1 - 1].externo) { L0.sala[k] = v1; L0.vao[k] = 1; }   // galeria: o vão continua aberto
      else L0.sala[k] = -1;
    }
  }
  // 5) escadas: cada célula do trecho fica na camada da sua altura; na outra camada vira vão
  const naOutra = [];
  TRECHOS.forEach((t, ti) => {
    const i1 = Math.max(0, Math.floor(t.x1 / C)), i2 = Math.min(W - 1, Math.floor(t.x2 / C));
    const j1 = Math.max(0, Math.floor(t.z1 / C)), j2 = Math.min(H - 1, Math.floor(t.z2 / C));
    for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) {
      const x = (i + 0.5) * C, z = (j + 0.5) * C;
      if (x < t.x1 - 0.01 || x >= t.x2 + 0.01 || z < t.z1 - 0.01 || z >= t.z2 + 0.01) continue;
      const k = idxCel(i, j);
      const s = { y: t.tipo === 'patamar' ? t.y : alturaLance(t, x, z) };
      const n = camadaDaAltura(s.y), L = niveis[n];
      if (L.sala[k] <= 0) L.sala[k] = salaDaEscada(t.escada, n);
      L.alt[k] = s.y; L.esc[k] = 1; L.trecho[k] = ti + 1; L.vao[k] = 0; L.bloq[k] = 0;
      naOutra.push([outra(n), k, s.y, t.escada]);
    }
  });
  // na outra camada: o vão da escada. Um piso de outra sala bem acima do degrau (mais de
  // 2,1 m, como o corredor do térreo sobre o patamar do ginásio) continua sendo piso.
  for (const [m, k, y, e] of naOutra) {
    const O = niveis[m], v = O.sala[k];
    if (O.esc[k] === 1) continue;
    const daEscada = v > 0 && (salas[v - 1].id === e.a || salas[v - 1].id === e.b);
    if (v > 0 && !daEscada && salas[v - 1].y > y + 2.1) continue;
    if (v > 0) O.vao[k] = 1; else O.sala[k] = -1;
  }
  // 6) altura e "dá para andar"
  for (const n of LISTA_NIVEIS) {
    const L = niveis[n];
    for (let k = 0; k < N; k++) {
      const v = L.sala[k];
      if (v > 0 && L.esc[k] !== 1) L.alt[k] = salas[v - 1].y;
      const s = v > 0 ? salas[v - 1] : null;
      L.anda[k] = !L.vao[k] && !L.bloq[k] && (v === 0 || (s && s.tipo !== 'vazio' && s.tipo !== 'arquibancada')) ? 1 : 0;
    }
    const sv = (i, j) => (dentro(i, j) ? L.sala[idxCel(i, j)] : -1);
    for (let j = 0; j < H; j++) for (let i = 0; i <= W; i++) L.eV[i + j * (W + 1)] = tipoParede(n, sv(i - 1, j), sv(i, j));
    for (let j = 0; j <= H; j++) for (let i = 0; i < W; i++) L.eH[i + j * W] = tipoParede(n, sv(i, j - 1), sv(i, j));
  }
  abrirPortas();
  // 7) pontas das escadas abertas, desníveis fechados e portais entre as camadas
  for (const n of LISTA_NIVEIS) {
    const L = niveis[n], m = outra(n), O = niveis[m];
    cadaAresta((o, i, j, p, q) => {
      const e = lerAresta(L, o, i, j);
      if (L.anda[p] && L.anda[q]) {
        const d = Math.abs(L.alt[p] - L.alt[q]);
        const ponta = Math.max(pontaDeEscada(L, p, o), pontaDeEscada(L, q, o));
        // lance: a ponta abre sempre; patamar: abre grade e barreira, nunca parede de sala
        if (d <= PASSO_MAX + 0.05 && (ponta === 1 || (ponta === 2 && e !== ARESTA.PAREDE))) { porAresta(L, o, i, j, 0); return; }
        if (e === 0 && d > PASSO_MAX) porAresta(L, o, i, j, ARESTA.INVISIVEL);
        return;
      }
      if (L.anda[p] === L.anda[q]) return;
      const w = L.anda[p] ? p : q, h = w === p ? q : p;
      // parede só fecha o portal se do lado de lá houver uma sala nesta camada; se lá for "nada"
      // (a parede existe só porque a escada passa para a outra camada, como no patamar da
      // galeria coberta), ela abre: senão o jogador batia nela ao trocar de camada
      if (O.anda[h] && Math.abs(L.alt[w] - O.alt[h]) <= PASSO_MAX + 0.05 && (L.esc[w] || O.esc[h]) && (e !== ARESTA.PAREDE || L.sala[h] === -1)) {
        porAresta(L, o, i, j, 0);
        if (n === 0) portais.push({ de: { nivel: n, k: w }, para: { nivel: m, k: h } });
        else portais.push({ de: { nivel: m, k: h }, para: { nivel: n, k: w } });
        return;
      }
      if (e === 0 && (L.vao[h] || L.bloq[h])) porAresta(L, o, i, j, ARESTA.INVISIVEL);
    });
  }
  // o mesmo portal aparece uma vez em cada camada: fica um só
  {
    const vistos = new Set();
    for (let a = portais.length - 1; a >= 0; a--) {
      const p = portais[a], ch = `${p.de.k}|${p.para.k}`;
      if (vistos.has(ch)) portais.splice(a, 1); else vistos.add(ch);
    }
  }
  // folga (BFS a partir de células coladas em parede)
  for (const n of LISTA_NIVEIS) {
    const L = niveis[n];
    L.folga.fill(255);
    const fila = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = idxCel(i, j);
      if (!L.anda[k]) continue;
      if (L.eV[i + j * (W + 1)] || L.eV[i + 1 + j * (W + 1)] || L.eH[i + j * W] || L.eH[i + (j + 1) * W]) { L.folga[k] = 0; fila.push(k); }
    }
    for (let h = 0; h < fila.length; h++) {
      const k = fila[h], d = L.folga[k];
      if (d >= 3) continue;
      const i = k % W, j = (k - i) / W;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!podeMover(L, i, j, di, dj)) continue;
        const k2 = idxCel(i + di, j + dj);
        if (L.folga[k2] > d + 1) { L.folga[k2] = d + 1; fila.push(k2); }
      }
    }
  }
}

// portas: cada porta abre UMA parede só (a mesma linha, entre o mesmo par de salas).
// Antes, uma porta perto de um canto abria duas ou três paredes e deixava buracos.
function abrirPortas() {
  const publica = (v) => v === 0 || (v > 0 && (salas[v - 1].aberto || salas[v - 1].externo || ['circulacao', 'galeria', 'escada'].includes(salas[v - 1].tipo)));
  const portas = [];
  for (const [folha, lista] of Object.entries(PORTAS)) {
    const nf = camadaDaAltura(Y_FOLHA[folha]);
    for (const p of lista) {
      const m = paraMundo(folha, p[0], p[1]);
      const raio = (p[2] || 1.7) / 2;
      const [ci, cj] = celulaDe(m.x, m.z);
      const R = Math.ceil(raio / C) + 1;
      // procura na camada da folha; se ali não houver parede, na outra (sala com "y" próprio)
      for (const n of [nf, outra(nf)]) {
        const L = niveis[n];
        const grupos = new Map();   // "o|linha|A|B" -> arestas
        const add = (o, i, j, x, z, A, B) => {
          const d = Math.hypot(x - m.x, z - m.z); if (d > raio) return;
          const par = A < B ? `${A}|${B}` : `${B}|${A}`, chave = `${o}|${o === 'v' ? i : j}|${par}`;
          const g = grupos.get(chave) || { o, A: Math.min(A, B), B: Math.max(A, B), arestas: [], dmin: 1e9 };
          g.arestas.push({ o, i, j }); g.dmin = Math.min(g.dmin, d); grupos.set(chave, g);
        };
        const sv = (i, j) => (dentro(i, j) ? L.sala[idxCel(i, j)] : -1);
        for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R + 1; i++) {
          if (j < 0 || j >= H || i < 0 || i > W || L.eV[i + j * (W + 1)] !== ARESTA.PAREDE) continue;
          add('v', i, j, i * C, (j + 0.5) * C, sv(i - 1, j), sv(i, j));
        }
        for (let j = cj - R; j <= cj + R + 1; j++) for (let i = ci - R; i <= ci + R; i++) {
          if (j < 0 || j > H || i < 0 || i >= W || L.eH[i + j * W] !== ARESTA.PAREDE) continue;
          add('h', i, j, (i + 0.5) * C, j * C, sv(i, j - 1), sv(i, j));
        }
        // a melhor parede: a que liga a um corredor/pátio, com mais trecho aberto e mais perto do ponto
        let melhor = null, nota = -1e9;
        for (const g of grupos.values()) {
          if (g.A < 0) continue;
          const nn = (publica(g.A) || publica(g.B) ? 100 : 0) + g.arestas.length * 3 - g.dmin * 4;
          if (nn > nota) { nota = nn; melhor = g; }
        }
        if (melhor) { portas.push({ L, folha, p, ...melhor }); break; }
      }
    }
  }
  // uma porta só por sala fechada (fica a que dá para corredor/pátio; uma porta que é a
  // única entrada da sala vizinha nunca é tirada). Auditório, quadra etc. podem ter várias.
  const VARIAS = new Set(['auditorio', 'quadra', 'galeria', 'escada', 'saida', 'circulacao']);
  const fechada = (v) => v > 0 && !publica(v) && !VARIAS.has(salas[v - 1].tipo);
  const contagem = new Map();
  const conta = (v, d) => contagem.set(v, (contagem.get(v) || 0) + d);
  for (const p of portas) { conta(p.A, 1); conta(p.B, 1); }
  const ordem = [...portas].sort((a, b) => (publica(a.A) || publica(a.B) ? 0 : 1) - (publica(b.A) || publica(b.B) ? 0 : 1) || b.arestas.length - a.arestas.length);
  const fica = new Set(portas);
  for (const v of new Set(portas.flatMap((p) => [p.A, p.B]))) {
    if (!fechada(v)) continue;
    const minhas = ordem.filter((p) => fica.has(p) && (p.A === v || p.B === v));
    for (const p of minhas.slice(1)) {
      const outro = p.A === v ? p.B : p.A;
      if (contagem.get(outro) <= 1) continue;                     // é a única entrada da outra sala
      fica.delete(p); conta(v, -1); conta(outro, -1);
    }
  }
  for (const p of portas) {
    relatorioPortas.push({ folha: p.folha, ponto: p.p, a: p.A, b: p.B, ficou: fica.has(p), nivel: p.L.n });
    if (!fica.has(p)) continue;
    for (const a of p.arestas) {
      if (a.o === 'v') p.L.eV[a.i + a.j * (W + 1)] = 0; else p.L.eH[a.i + a.j * W] = 0;
      p.L.aberturas.push(a);
    }
  }
}

// Sobras da medição da planta (pátio preso entre salas, frestas finas) viram
// parte da sala vizinha, para não aparecerem paredes duplas que não existem.
function preencherBuracos(L, fora) {
  const escolher = (cont) => {
    let melhor = 0, mp = -1;
    for (const [v, c] of cont) { const p = c * (salas[v - 1].aberto ? 5 : 1); if (p > mp) { mp = p; melhor = v; } }
    return melhor;
  };
  // 1) bolsões fechados pequenos (< 80 m²)
  const visto = new Uint8Array(N);
  for (let k0 = 0; k0 < N; k0++) {
    if (L.sala[k0] !== fora || visto[k0]) continue;
    const cel = [k0]; visto[k0] = 1;
    let borda = false;
    const viz = new Map();
    for (let h = 0; h < cel.length; h++) {
      const k = cel[h], i = k % W, j = (k - i) / W;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + di, jj = j + dj;
        if (!dentro(ii, jj)) { borda = true; continue; }
        const k2 = idxCel(ii, jj), v = L.sala[k2];
        if (v === fora) { if (!visto[k2]) { visto[k2] = 1; cel.push(k2); } }
        else if (v > 0 && salas[v - 1].tipo !== 'vazio') viz.set(v, (viz.get(v) || 0) + 1);
        else borda = true; // encosta em outro tipo de "fora" (ex.: limite do lote)
      }
      if (cel.length * C * C > 80) borda = true;
    }
    if (!borda && viz.size) { const v = escolher(viz); for (const k of cel) L.sala[k] = v; }
  }
  // 2) frestas finas entre salas: até 1,6 m na mesma folha da planta; até 2,4 m entre blocos
  //    diferentes (vãos que não existem na escola: os prédios encostam um no outro)
  const lim = Math.round(2.4 / C), limFolha = Math.round(1.6 / C);
  const bom = (r) => r.tipo !== 'escada' && !r.externo;
  const novo = new Int16Array(L.sala);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = idxCel(i, j);
    if (L.sala[k] !== fora) continue;
    for (const [di, dj] of [[1, 0], [0, 1]]) {
      let a = 0, b = 0, da = 0, db = 0;
      for (let s = 1; s <= lim; s++) { const ii = i - di * s, jj = j - dj * s; if (!dentro(ii, jj)) break; const v = L.sala[idxCel(ii, jj)]; if (v !== fora) { a = v; da = s; break; } }
      for (let s = 1; s <= lim; s++) { const ii = i + di * s, jj = j + dj * s; if (!dentro(ii, jj)) break; const v = L.sala[idxCel(ii, jj)]; if (v !== fora) { b = v; db = s; break; } }
      if (a > 0 && b > 0 && a !== b && salas[a - 1].tipo !== 'vazio' && salas[b - 1].tipo !== 'vazio' && !salas[a - 1].externo && !salas[b - 1].externo) {
        const ra = salas[a - 1], rb = salas[b - 1], gap = da + db - 1;
        if (ra.folha === rb.folha ? gap <= limFolha : gap <= lim) {
          if (ra.folha === rb.folha) novo[k] = rb.aberto && !ra.aberto ? b : ra.aberto && !rb.aberto ? a : (da <= db ? a : b);
          else novo[k] = bom(ra) && !bom(rb) ? a : bom(rb) && !bom(ra) ? b : (da <= db ? a : b);
          break;
        }
      }
    }
  }
  L.sala.set(novo);
}

function tipoParede(n, a, b) {
  if (a === b) return 0;
  const ra = a > 0 ? salas[a - 1] : null, rb = b > 0 ? salas[b - 1] : null;
  const va = ra?.tipo === 'vazio', vb = rb?.tipo === 'vazio';
  if (va || vb) return a === -1 || b === -1 ? ARESTA.INVISIVEL : ARESTA.GRADE;
  if (a === -1 || b === -1) {
    const r = ra || rb;
    if (!r) return ARESTA.INVISIVEL;
    // no térreo, "nada" ao lado de piso externo (galeria) é um desnível: guarda-corpo, não parede
    return r.externo && n === 0 ? ARESTA.INVISIVEL : ARESTA.PAREDE;
  }
  if (a === 0 || b === 0) return (ra || rb).externo ? 0 : ARESTA.PAREDE;
  if (ra.aberto && rb.aberto && (ra.grupo || '') === (rb.grupo || '')) return 0;
  return ARESTA.PAREDE;
}

// ---------- movimento e colisão ----------
function bloqueadoX(L, i, j) { // entre (i-1,j) e (i,j)
  return L.eV[i + j * (W + 1)] !== 0;
}
function bloqueadoZ(L, i, j) { // entre (i,j-1) e (i,j)
  return L.eH[i + j * W] !== 0;
}
export function podeMover(L, i, j, di, dj) {
  const ni = i + di, nj = j + dj;
  if (!dentro(ni, nj) || !L.anda[idxCel(ni, nj)]) return false;
  if (dj === 0) return !bloqueadoX(L, di > 0 ? i + 1 : i, j);
  if (di === 0) return !bloqueadoZ(L, i, dj > 0 ? j + 1 : j);
  return podeMover(L, i, j, di, 0) && podeMover(L, ni, j, 0, dj) &&
         podeMover(L, i, j, 0, dj) && podeMover(L, i, nj, di, 0);
}

function distSeg(px, pz, ax, az, bx, bz) {
  const cx = Math.min(Math.max(px, Math.min(ax, bx)), Math.max(ax, bx));
  const cz = Math.min(Math.max(pz, Math.min(az, bz)), Math.max(az, bz));
  return Math.hypot(px - cx, pz - cz);
}

/** true se um círculo de raio r em (x,z) não encosta em parede */
export function livre(nivel, x, z, r = 0.28) {
  const L = niveis[nivel];
  const [i, j] = celulaDe(x, z);
  if (!dentro(i, j) || !L.anda[idxCel(i, j)]) return false;
  for (let jj = j - 1; jj <= j + 1; jj++) {
    if (jj < 0 || jj >= H) continue;
    for (let ii = i - 1; ii <= i + 2; ii++) {
      if (ii < 0 || ii > W) continue;
      if (L.eV[ii + jj * (W + 1)] && distSeg(x, z, ii * C, jj * C, ii * C, (jj + 1) * C) < r) return false;
    }
  }
  for (let jj = j - 1; jj <= j + 2; jj++) {
    if (jj < 0 || jj > H) continue;
    for (let ii = i - 1; ii <= i + 1; ii++) {
      if (ii < 0 || ii >= W) continue;
      if (L.eH[ii + jj * W] && distSeg(x, z, ii * C, jj * C, (ii + 1) * C, jj * C) < r) return false;
    }
  }
  return true;
}

export function salaEm(nivel, x, z) {
  const [i, j] = celulaDe(x, z);
  if (!dentro(i, j)) return -1;
  return niveis[nivel].sala[idxCel(i, j)];
}

/** altura do piso onde se anda em (x, z) na camada: piso da sala, degrau ou terreno */
export function alturaEm(nivel, x, z) {
  const [i, j] = celulaDe(x, z);
  if (!dentro(i, j)) return alturaTerreno(x, z);
  const L = niveis[nivel], k = idxCel(i, j), a = L.alt[k];
  if (L.esc[k] === 1) { const s = superficieEscada(x, z, a); return s && Math.abs(s.y - a) < 0.6 ? s.y : a; }
  if (L.sala[k] === 0 || L.sala[k] === -1) { const t = alturaTerreno(x, z); return Math.abs(t - a) < 0.6 ? t : a; }
  return a;
}

/** a camada em que se está em (x, z), vindo da camada n na altura yRef (atravessa os portais) */
export function camadaEm(n, x, z, yRef = null) {
  const [i, j] = celulaDe(x, z);
  if (!dentro(i, j)) return n;
  const k = idxCel(i, j);
  if (niveis[n].anda[k]) return n;
  const m = outra(n);
  if (niveis[m].anda[k] && (yRef === null || Math.abs(alturaEm(m, x, z) - yRef) <= 0.6)) return m;
  return n;
}

/** a camada andável em (x, z) mais perto da altura y (sem y: o térreo primeiro) */
export function camadaMaisPerto(x, z, y = null) {
  const [i, j] = celulaDe(x, z);
  if (!dentro(i, j)) return 0;
  const k = idxCel(i, j);
  const ok = LISTA_NIVEIS.filter((n) => niveis[n].anda[k]);
  if (!ok.length) return y !== null && y <= -2.2 ? -1 : 0;
  if (y === null || ok.length === 1) return ok[0];
  return ok.reduce((a, b) => (Math.abs(niveis[b].alt[k] - y) < Math.abs(niveis[a].alt[k] - y) ? b : a));
}

/** nome da escada ou rampa em (x, z), ou null */
export function ligacaoEm(x, z) {
  const s = superficieEscada(x, z);
  if (s) return s.escada.nome;
  const t = terrenoEm(x, z);
  return t.tipo === 'rampa' && t.anda ? t.nome : null;
}

/** célula andável mais próxima de (x,z) */
export function celulaLivreProxima(nivel, x, z, salaIdx = null) {
  const L = niveis[nivel];
  const [ci, cj] = celulaDe(x, z);
  for (let r = 0; r < 40; r++) {
    let melhor = -1, md = Infinity;
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !dentro(i, j)) continue;
      const k = idxCel(i, j);
      if (!L.anda[k] || (salaIdx !== null && L.sala[k] !== salaIdx)) continue;
      const d = (i - ci) ** 2 + (j - cj) ** 2 - L.folga[k] * 0.5;
      if (d < md) { md = d; melhor = k; }
    }
    if (melhor >= 0) return melhor;
  }
  return -1;
}

// ---------- pontos de referência das salas ----------
export function pontoDaSala(sala) {
  const r = sala.rets.reduce((a, b) => ((b.x2 - b.x1) * (b.z2 - b.z1) > (a.x2 - a.x1) * (a.z2 - a.z1) ? b : a));
  let k = celulaLivreProxima(sala.nivel, (r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2, sala.idx), n = sala.nivel;
  if (k < 0) { n = outra(n); k = celulaLivreProxima(n, (r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2, sala.idx); } // escada: parte na outra camada
  if (k < 0) return null;
  const c = centro(k);
  return { ...c, nivel: n, k, y: alturaEm(n, c.x, c.z) };
}

// ---------- escadas ----------
// escadas: todas as de ESCADAS. As que têm "trechos" são de verdade (andáveis);
// uma escada sem trechos ainda liga as duas salas "por teletransporte" (reserva).
export const escadas = [];
export function escadaDaSala(idx) {
  for (const e of escadas) {
    if (e.trechos) continue;
    if (e.salaA?.idx === idx) return { escada: e, de: e.pa, para: e.pb };
    if (e.salaB?.idx === idx) return { escada: e, de: e.pb, para: e.pa };
  }
  return null;
}

// ---------- A* / Dijkstra ----------
const TOTAL = N * LISTA_NIVEIS.length;
const g = new Float32Array(TOTAL);
const veio = new Int32Array(TOTAL);
const marca = new Uint32Array(TOTAL);
const fechado = new Uint32Array(TOTAL);
let geracao = 0;
const PENA = [1.6, 0.7, 0.2, 0];
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
const ligacoes = new Map();
function ligar(pa, pb, custo) {
  const na = LI.get(pa.nivel) * N + pa.k, nb = LI.get(pb.nivel) * N + pb.k;
  (ligacoes.get(na) || ligacoes.set(na, []).get(na)).push([nb, custo]);
  (ligacoes.get(nb) || ligacoes.set(nb, []).get(nb)).push([na, custo]);
}
/** vizinhos por portal/escada de um nó (nivel, k): [{nivel, k}] (para testes) */
export function vizinhosPortal(nivel, k) {
  return (ligacoes.get(LI.get(nivel) * N + k) || []).map(([no]) => ({ nivel: LISTA_NIVEIS[Math.floor(no / N)], k: no % N }));
}

class Heap {
  constructor() { this.n = []; this.p = []; }
  get tamanho() { return this.n.length; }
  push(no, pri) {
    const n = this.n, p = this.p; let i = n.length; n.push(no); p.push(pri);
    while (i > 0) { const pa = (i - 1) >> 1; if (p[pa] <= pri) break; n[i] = n[pa]; p[i] = p[pa]; i = pa; }
    n[i] = no; p[i] = pri;
  }
  pop() {
    const n = this.n, p = this.p, topo = n[0], ln = n.pop(), lp = p.pop();
    if (n.length) {
      let i = 0; const t = n.length;
      for (;;) { let c = 2 * i + 1; if (c >= t) break; if (c + 1 < t && p[c + 1] < p[c]) c++; if (p[c] >= lp) break; n[i] = n[c]; p[i] = p[c]; i = c; }
      n[i] = ln; p[i] = lp;
    }
    return topo;
  }
}

function busca(origemNo, alvoNo) {
  geracao++;
  const heap = new Heap();
  g[origemNo] = 0; veio[origemNo] = -1; marca[origemNo] = geracao;
  const ai = alvoNo >= 0 ? (alvoNo % N) % W : 0, aj = alvoNo >= 0 ? Math.floor((alvoNo % N) / W) : 0;
  const h = (no) => {
    if (alvoNo < 0) return 0;
    const k = no % N, di = Math.abs((k % W) - ai), dj = Math.abs(Math.floor(k / W) - aj);
    return Math.max(di, dj) + (Math.SQRT2 - 1) * Math.min(di, dj);
  };
  heap.push(origemNo, h(origemNo));
  while (heap.tamanho) {
    const no = heap.pop();
    if (fechado[no] === geracao) continue;
    fechado[no] = geracao;
    if (no === alvoNo) return true;
    const li = Math.floor(no / N), k = no - li * N, L = niveis[LISTA_NIVEIS[li]];
    const i = k % W, j = (k - i) / W;
    for (const [di, dj, custo] of DIRS) {
      if (!podeMover(L, i, j, di, dj)) continue;
      const k2 = k + di + dj * W, n2 = li * N + k2;
      const ng = g[no] + custo * (1 + PENA[Math.min(3, L.folga[k2])]);
      if (marca[n2] !== geracao || ng < g[n2]) {
        marca[n2] = geracao; g[n2] = ng; veio[n2] = no; heap.push(n2, ng + h(n2));
      }
    }
    const lig = ligacoes.get(no);
    if (lig) for (const [n2, custo] of lig) {
      const ng = g[no] + custo;
      if (marca[n2] !== geracao || ng < g[n2]) { marca[n2] = geracao; g[n2] = ng; veio[n2] = no; heap.push(n2, ng + h(n2)); }
    }
  }
  return alvoNo < 0;
}

function noDe(p) {
  const k = celulaLivreProxima(p.nivel, p.x, p.z);
  return k < 0 ? -1 : LI.get(p.nivel) * N + k;
}

/** Visada livre entre dois pontos (para suavizar rotas) */
export function visivel(nivel, a, b, r = 0.3) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), passos = Math.max(1, Math.ceil(d / 0.18));
  for (let s = 0; s <= passos; s++) {
    const t = s / passos;
    if (!livre(nivel, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, r)) return false;
  }
  return true;
}

function suavizar(nivel, pts) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  let a = 0;
  while (a < pts.length - 1) {
    let b = a + 1;
    while (b + 1 < pts.length && b - a < 120 && visivel(nivel, pts[a], pts[b + 1])) b++;
    out.push(pts[b]);
    a = b;
  }
  return out;
}

/**
 * Rota de `origem` até `destino` ({x,z,nivel}).
 * Retorna { trechos: [{nivel, pts:[{x,z}], salas:[idx...] }], custo } ou null.
 * Um trecho novo começa quando a rota passa de uma camada para a outra (numa escada ou rampa).
 */
export function rota(origem, destino) {
  const a = noDe(origem), b = noDe(destino);
  if (a < 0 || b < 0) return null;
  if (!busca(a, b)) return null;
  const nos = [];
  for (let n = b; n !== -1; n = veio[n]) nos.push(n);
  nos.reverse();
  const trechos = [];
  let atual = null;
  for (const no of nos) {
    const li = Math.floor(no / N), k = no - li * N, nivel = LISTA_NIVEIS[li];
    if (!atual || atual.nivel !== nivel) { atual = { nivel, bruto: [], salas: [] }; trechos.push(atual); }
    atual.bruto.push(centro(k));
    atual.salas.push(niveis[nivel].sala[k]);
  }
  for (const t of trechos) {
    t.pts = suavizar(t.nivel, t.bruto);
    if (t === trechos[0] && livre(t.nivel, origem.x, origem.z)) t.pts[0] = { x: origem.x, z: origem.z };
  }
  return { trechos, custo: g[b] * C };
}

/** Distâncias a partir de um ponto para todo o mapa (para "banheiro mais perto") */
export function distanciasDe(origem) {
  const a = noDe(origem);
  if (a < 0) return null;
  busca(a, -1);
  const ger = geracao;
  return (p) => {
    const k = celulaLivreProxima(p.nivel, p.x, p.z);
    const no = LI.get(p.nivel) * N + k;
    return marca[no] === ger ? g[no] * C : Infinity;
  };
}

construir();
for (const p of portais) ligar(p.de, p.para, 1);
for (const e of ESCADAS) {
  const a = salaPorId.get(e.a), b = salaPorId.get(e.b);
  const esc = { ...e, salaA: a, salaB: b, pa: a && pontoDaSala(a), pb: b && pontoDaSala(b) };
  escadas.push(esc);
  if (!e.trechos && esc.pa && esc.pb) ligar(esc.pa, esc.pb, 12); // reserva: escada sem trechos
}
// conferência: cada escada de verdade precisa de um portal (quando muda de camada)
for (const e of ESCADAS) {
  if (!e.trechos) continue;
  const ys = e.trechos.flatMap((t) => (t[0] === 'lance' ? [t[6], t[7]] : [t[5]]));
  const muda = Math.min(...ys) <= -2.2 && Math.max(...ys) > -2.2;
  if (!muda) continue;
  const tem = portais.some((p) => { const c = centro(p.de.k); const s = superficieEscada(c.x, c.z); return s && s.escada.nome === e.nome; });
  if (!tem) avisos.push(`Escada "${e.nome}": não ficou ligada entre os andares (confira os trechos em dados/planta.js)`);
}
for (const a of avisos) console.warn(a);
