// Desenha as escadas de dados/planta.js (ESCADAS com "trechos"): degraus de verdade
// (ou rampa lisa), patamares e corrimãos brancos nos lados abertos e nas bordas do vão.
// Para andar, cada lance é uma rampa (relevo.js / mapa.js); aqui é só o desenho.
import * as THREE from 'three';
import { Montador } from './montador.js';
import { LANCES, PATAMARES, alturaLance } from './relevo.js';
import { W, H, CELULA as C, niveis, ARESTA, TRECHOS, alturaEm } from './mapa.js';

const PISO = '#DAD5CB', LATERAL = '#B9B2A6', BOCEL = '#5B6170', BRANCO = '#F5F6F7';
const ALT_CORRIMAO = 0.92;

/** barra reta de P a Q (pontos {x,y,z}) com seção quadrada e (lados) */
function barra(m, P, Q, e, hex) {
  const dx = Q.x - P.x, dy = Q.y - P.y, dz = Q.z - P.z;
  const len = Math.hypot(dx, dy, dz); if (len < 1e-4) return;
  const d = [dx / len, dy / len, dz / len];
  // lado horizontal perpendicular e "cima" perpendicular aos dois
  let s = [-d[2], 0, d[0]]; const ls = Math.hypot(s[0], s[2]);
  s = ls < 1e-4 ? [1, 0, 0] : [s[0] / ls, 0, s[2] / ls];
  const u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
  const h = e / 2;
  const o = [P.x - s[0] * h - u[0] * h, P.y - s[1] * h - u[1] * h, P.z - s[2] * h - u[2] * h];
  const L = [dx, dy, dz], S = s.map((v) => v * e), U = u.map((v) => v * e);
  const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const neg = (a) => a.map((v) => -v);
  m.face(o, L, S, neg(u), hex);                         // baixo
  m.face(soma(o, U), S, L, u, hex);                     // cima
  m.face(o, U, L, neg(s), hex);                         // lado
  m.face(soma(o, S), L, U, s, hex);                     // outro lado
}

/** retângulo do lance entre as distâncias s0 e s1 (medidas do pé, subindo) */
function faixa(l, s0, s1) {
  if (l.sobe === 'N') return [l.x1, l.z2 - s1, l.x2, l.z2 - s0];
  if (l.sobe === 'S') return [l.x1, l.z1 + s0, l.x2, l.z1 + s1];
  if (l.sobe === 'L') return [l.x1 + s0, l.z1, l.x1 + s1, l.z2];
  return [l.x2 - s1, l.z1, l.x2 - s0, l.z2];
}

/** de a1 a a2 (metros) até cobrir também as células que mapa.js marca como escada (centro dentro) */
function naGrade(a1, a2) {
  const i1 = Math.ceil((a1 - 0.01) / C - 0.5), i2 = Math.ceil((a2 + 0.01) / C - 0.5) - 1;
  return i2 >= i1 ? [Math.min(a1, i1 * C), Math.max(a2, (i2 + 1) * C)] : [a1, a2];
}

export function construirEscadas(grupo) {
  const mDeg = new Montador(1.2), mLat = new Montador(1.2), mCorr = new Montador(1);

  // ---------- lances ----------
  // Na largura, o desenho vai até a borda das células andáveis (como os corrimãos); nas pontas,
  // uma sapata no nível do pé/topo cobre o resto da célula. Sem isso sobrava uma fresta de até
  // 20 cm entre o degrau e o piso/corrimão, aberta para o céu.
  for (const l0 of LANCES) {
    const l = { ...l0 };
    if (l.eixo === 'z') [l.x1, l.x2] = naGrade(l0.x1, l0.x2);
    else [l.z1, l.z2] = naGrade(l0.z1, l0.z2);
    {
      const [e1, e2] = l.eixo === 'z' ? naGrade(l0.z1, l0.z2) : naGrade(l0.x1, l0.x2);
      const a1 = l.eixo === 'z' ? l0.z1 : l0.x1, a2 = l.eixo === 'z' ? l0.z2 : l0.x2;
      const peNoMenor = l.sobe === 'S' || l.sobe === 'L';         // o pé fica no lado de menor coordenada
      const yMenor = peNoMenor ? l.yBaixo : l.yAlto, yMaior = peNoMenor ? l.yAlto : l.yBaixo;
      const sapata = (b1, b2, y) => {
        if (b2 - b1 < 0.005) return;
        if (l.eixo === 'z') mDeg.caixa(l.x1, l.yBaixo - 0.18, b1, l.x2, y, b2, PISO);
        else mDeg.caixa(b1, l.yBaixo - 0.18, l.z1, b2, y, l.z2, PISO);
      };
      sapata(e1, a1, yMenor);
      sapata(a2, e2, yMaior);
    }
    const comp = l.eixo === 'z' ? l.z2 - l.z1 : l.x2 - l.x1;
    const dy = l.yAlto - l.yBaixo;
    const fundo = l.yBaixo - 0.18;
    if (l.rampa) {
      // rampa lisa: tampo inclinado + laterais
      const [x1, z1, x2, z2] = [l.x1, l.z1, l.x2, l.z2];
      const P = (x, z) => [x, alturaLance(l, x, z) + 0.02, z];
      const a = P(x1, z1), b = P(x2, z1), c = P(x2, z2), d = P(x1, z2);
      const n = l.eixo === 'x' ? [-(l.sobe === 'L' ? dy : -dy) / comp, 1, 0] : [0, 1, -(l.sobe === 'S' ? dy : -dy) / comp];
      const nn = Math.hypot(...n), nr = n.map((v) => v / nn);
      mDeg.face(d, [c[0] - d[0], c[1] - d[1], c[2] - d[2]], [a[0] - d[0], a[1] - d[1], a[2] - d[2]], nr, PISO);
      // laterais (do fundo até o tampo)
      for (const [p, q, nor] of [[a, b, [0, 0, -1]], [c, d, [0, 0, 1]], [d, a, [-1, 0, 0]], [b, c, [1, 0, 0]]]) {
        mLat.face([p[0], fundo, p[2]], [q[0] - p[0], 0, q[2] - p[2]], [0, Math.max(p[1], q[1]) - fundo, 0], nor, LATERAL);
      }
      continue;
    }
    // degraus: "degraus" espelhos; os pisos ficam entre eles
    const r = Math.max(2, l.degraus), np = r - 1, passo = comp / np;
    for (let k = 1; k <= np; k++) {
      const y = l.yBaixo + (k * dy) / r;
      const [x1, z1, x2, z2] = faixa(l, (k - 1) * passo, k * passo);
      mDeg.caixa(x1, fundo, z1, x2, y, z2, PISO);
      // bocel escuro na quina do degrau (ajuda a ver os degraus de cima)
      const [bx1, bz1, bx2, bz2] = faixa(l, (k - 1) * passo, (k - 1) * passo + 0.05);
      mLat.caixa(bx1, y - 0.03, bz1, bx2, y + 0.006, bz2, BOCEL);
    }
    // o último espelho (até o piso de cima) e uma sapata sob o primeiro
    const [ux1, uz1, ux2, uz2] = faixa(l, comp - 0.02, comp);
    mLat.caixa(ux1, fundo, uz1, ux2, l.yAlto - 0.005, uz2, LATERAL);
  }

  // ---------- patamares ----------
  for (const p of PATAMARES) {
    const [x1, x2] = naGrade(p.x1, p.x2), [z1, z2] = naGrade(p.z1, p.z2);
    mDeg.caixa(x1, p.y - 0.2, z1, x2, p.y, z2, PISO);
  }

  // ---------- corrimãos: bordas abertas das escadas e do vão ----------
  // Cada aresta "invisível" (desnível) que toca uma escada ou o vão dela ganha corrimão,
  // na altura do lado mais alto. Arestas com parede ou abertas (pontas) não ganham.
  const semCorrimao = (L, k) => {
    if (L.esc[k] !== 1) return false;
    const t = TRECHOS[L.trecho[k] - 1];
    return t && !t.corrimao;
  };
  const postes = new Set();
  for (const n of [0, -1]) {
    const L = niveis[n], O = niveis[n === 0 ? -1 : 0];
    const ver = (o, i, j, p, q, ax, az, bx, bz, ox, oz) => {
      if ((o === 'v' ? L.eV[i + j * (W + 1)] : L.eH[i + j * W]) !== ARESTA.INVISIVEL) return;
      const toca = (k) => L.esc[k] === 1 || L.vao[k] || O.esc[k] === 1;
      if (!toca(p) && !toca(q)) return;
      if (!L.anda[p] && !L.anda[q]) return;
      if (semCorrimao(L, p) || semCorrimao(L, q) || semCorrimao(O, p) || semCorrimao(O, q)) return;
      // altura de cada lado na beira da aresta (ox, oz: para dentro do lado q)
      const alt = (k, sx, sz, sinal) => {
        const x = sx - ox * 0.12 * sinal, z = sz - oz * 0.12 * sinal;
        if (L.anda[k]) return alturaEm(n, x, z);
        if (O.anda[k]) return alturaEm(O.n, x, z);
        return -Infinity;
      };
      const ha = [alt(p, ax, az, 1), alt(p, bx, bz, 1)], hb = [alt(q, ax, az, -1), alt(q, bx, bz, -1)];
      const lado = Math.max(...ha) >= Math.max(...hb) ? 0 : 1;
      const hs = lado === 0 ? ha : hb;
      const kAlto = lado === 0 ? p : q;
      if (!L.anda[kAlto]) return;                      // o lado de cima é da outra camada: ela desenha
      const A = { x: ax, y: hs[0] + ALT_CORRIMAO, z: az }, B = { x: bx, y: hs[1] + ALT_CORRIMAO, z: bz };
      barra(mCorr, A, B, 0.06, BRANCO);
      barra(mCorr, { ...A, y: A.y - 0.45 }, { ...B, y: B.y - 0.45 }, 0.035, BRANCO);
      for (const [P, hh] of [[A, hs[0]], [B, hs[1]]]) {
        const ch = `${P.x.toFixed(2)}|${P.z.toFixed(2)}|${n}`;
        if (postes.has(ch)) continue;
        postes.add(ch);
        if ((Math.round(P.x / C) + Math.round(P.z / C)) % 3 !== 0) continue;   // um poste a cada ~1,2 m
        mCorr.caixa(P.x - 0.03, hh, P.z - 0.03, P.x + 0.03, hh + ALT_CORRIMAO, P.z + 0.03, BRANCO);
      }
    };
    for (let j = 0; j < H; j++) for (let i = 1; i < W; i++) ver('v', i, j, i - 1 + j * W, i + j * W, i * C, j * C, i * C, (j + 1) * C, 1, 0);
    for (let j = 1; j < H; j++) for (let i = 0; i < W; i++) ver('h', i, j, i + (j - 1) * W, i + j * W, i * C, j * C, (i + 1) * C, j * C, 0, 1);
  }

  const pisos = [];
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const [m, piso] of [[mDeg, true], [mLat, false], [mCorr, false]]) {
    const ms = m.malha(mat, { sombra: true });
    if (!ms) continue;
    grupo.add(ms);
    if (piso) pisos.push(ms);
  }
  return { pisos };
}
