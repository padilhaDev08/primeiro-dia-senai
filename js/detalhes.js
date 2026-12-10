// Móveis de cada ambiente e o exterior real (fachada, estacionamento, entorno).
// Referências: fotos de divulgação da unidade (fachada com faixa azul, marquise,
// totem, piso azul, gradil branco, mastros, palmeiras; ginásio em chapa metálica
// cinza) e o laboratório de 2026 (piso branco, bancadas brancas, cadeiras pretas).
import * as THREE from 'three';
import { Montador } from './montador.js';
import { texturaTexto } from './texturas.js';
import { W, H, CELULA as C, niveis, salas } from './mapa.js';
import { CALCADA } from '../dados/planta.js';
import { terrenoEm, alturaTerreno, alturaRampa } from './relevo.js';
import { ENTORNO } from '../dados/entorno.js';

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
export const maiorRet = (s) => s.rets.reduce((a, b) => ((b.x2 - b.x1) * (b.z2 - b.z1) > (a.x2 - a.x1) * (a.z2 - a.z1) ? b : a));

const AZUL = '#1E4FBF';
const LARANJA = '#FF8A3D';
const PRETO = '#22252B';

// ---------------------------------------------------------------------
// Sistema de coordenadas "da sala": f = distância da parede da frente,
// l = posição ao longo dessa parede. A frente é a parede oeste (se a sala é
// mais larga que funda) ou a norte.
// ---------------------------------------------------------------------
function local(R) {
  const w = R.x2 - R.x1, d = R.z2 - R.z1;
  const frenteX = w >= d;
  const F = frenteX ? w : d, L = frenteX ? d : w;
  return {
    F, L,
    /** adiciona objeto com tamanho em (f, l) */
    put(I, geo, f, l, y, tf, tl, ty, hex, rotExtra = 0) {
      const x = frenteX ? R.x1 + f : R.x1 + l, z = frenteX ? R.z1 + l : R.z1 + f;
      I.add(geo, x, y, z, frenteX ? tf : tl, ty, frenteX ? tl : tf, rotExtra, hex);
    },
  };
}

function grade(R, dx, dz, margem, fn) {
  const w = R.x2 - R.x1, d = R.z2 - R.z1;
  const nx = Math.floor((w - margem * 2) / dx) + 1, nz = Math.floor((d - margem * 2) / dz) + 1;
  if (nx < 1 || nz < 1 || w < margem * 2 || d < margem * 2) return;
  const ox = R.x1 + (w - (nx - 1) * dx) / 2, oz = R.z1 + (d - (nz - 1) * dz) / 2;
  for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) fn(ox + a * dx, oz + b * dz, a, b);
}

const cadeira = (I, x, z, rot, hex = PRETO) => {
  I.add('caixa', x, 0.45, z, 0.44, 0.06, 0.44, rot, hex);
  I.add('caixa', x - Math.sin(rot) * 0.2, 0.72, z - Math.cos(rot) * 0.2, 0.44, 0.5, 0.05, rot, hex);
  I.add('cilindro6', x, 0.22, z, 0.06, 0.44, 0.06, 0, '#4B5563');
};
const mesa = (I, x, z, sx, sz, hex = '#F3F4F6', alt = 0.75) => {
  I.add('caixa', x, alt - 0.03, z, sx, 0.06, sz, 0, hex);
  I.add('caixa', x, (alt - 0.06) / 2, z, Math.max(0.06, sx - 0.15), alt - 0.06, 0.05, 0, '#6B7280');
};
const planta = (I, x, z, e = 1) => {
  I.add('cilindro', x, 0.25 * e, z, 0.45 * e, 0.5 * e, 0.45 * e, 0, '#F1EEE8');
  I.add('esfera', x, 0.85 * e, z, 0.8 * e, 0.9 * e, 0.8 * e, 0, '#3E8E4A');
};
const monitor = (I, x, z, rot) => {
  I.add('caixa', x, 1.0, z, 0.55, 0.34, 0.04, rot, '#111827');
  I.add('caixa', x, 0.82, z, 0.06, 0.12, 0.06, rot, '#374151');
};

// Ilha de 8 carteiras trapezoidais (tampo branco, borda de madeira, oval azul
// no centro, pés cinza) com cadeiras azul-marinho, eixo longo paralelo ao quadro.
const MARINHO = '#2C3E78';
function ilhas(I, R, Lc, frenteX) {
  const tf = 1.5, tl = 2.1, gap = 0.34;              // tampo (f × l) e espaço da cadeira
  const pf = tf + gap * 2 + 0.25, pl = tl + gap * 2 + 0.3;
  const f0 = 2.3, f1 = Lc.F - 0.25, l0 = 0.25, l1 = Lc.L - 0.25;
  const nf = Math.floor((f1 - f0) / pf), nl = Math.floor((l1 - l0) / pl);
  if (nf < 1 || nl < 1) return;
  const of = f0 + (f1 - f0 - nf * pf) / 2 + pf / 2, ol = l0 + (l1 - l0 - nl * pl) / 2 + pl / 2;
  const mundo = (f, l) => (frenteX ? [R.x1 + f, R.z1 + l] : [R.x1 + l, R.z1 + f]);
  for (let a = 0; a < nf; a++) for (let b = 0; b < nl; b++) {
    const f = of + a * pf, l = ol + b * pl;
    const [x, z] = mundo(f, l);
    Lc.put(I, 'octo', f, l, 0.735, tf + 0.05, tl + 0.05, 0.03, '#C8955A');
    Lc.put(I, 'octo', f, l, 0.76, tf, tl, 0.025, '#EEF0F2');
    Lc.put(I, 'cilindro', f, l, 0.775, tf * 0.42, tl * 0.4, 0.01, '#3A4F86');
    for (const ang of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {          // emendas entre os tampos
      const dx = Math.cos(ang), dz = Math.sin(ang);
      I.add('caixa', x, 0.774, z, 0.012, 0.004, Math.hypot(dx * (frenteX ? tf : tl), dz * (frenteX ? tl : tf)), Math.atan2(dx, dz), '#B7BCC3');
    }
    I.add('cilindro6', x, 0.37, z, 0.08, 0.72, 0.08, 0, '#A3A9B0');
    for (let k = 0; k < 8; k++) {
      const t = (k + 0.5) * (Math.PI / 4);
      const lf = Math.cos(t), ll = Math.sin(t);
      const [px, pz] = mundo(f + lf * tf * 0.4, l + ll * tl * 0.4);
      I.add('cilindro6', px, 0.37, pz, 0.035, 0.72, 0.035, 0, '#A3A9B0');           // pés
      const [cx, cz] = mundo(f + lf * (tf / 2 + gap * 0.8), l + ll * (tl / 2 + gap * 0.8));
      const dx = cx - x, dz = cz - z, n = Math.hypot(dx, dz) || 1;
      cadeira(I, cx, cz, Math.atan2(-dx / n, -dz / n), MARINHO);
    }
  }
}

// Barra cinza (bloco pintado) na metade de baixo das paredes da sala de aula
function rodapeCinza(I, s, R) {
  const L = niveis[s.nivel];
  const i1 = Math.ceil(R.x1 / C - 0.5), i2 = Math.floor(R.x2 / C - 0.5);
  const j1 = Math.ceil(R.z1 / C - 0.5), j2 = Math.floor(R.z2 / C - 0.5);
  const minha = (i, j) => i >= 0 && j >= 0 && i < W && j < H && L.sala[i + j * W] === s.idx;
  const COR = '#C9C8C2', A = 1.2, e = 0.09;
  // lados horizontais (norte/sul)
  for (const [j, jv, dz] of [[j1, j1, 1], [j2, j2 + 1, -1]]) {
    let ini = -1;
    for (let i = i1; i <= i2 + 1; i++) {
      const ok = i <= i2 && minha(i, j) && L.eH[i + jv * W] !== 0;
      if (ok && ini < 0) ini = i;
      if (!ok && ini >= 0) { I.add('caixa', ((ini + i) / 2) * C, A / 2, jv * C + dz * e, (i - ini) * C, A, 0.02, 0, COR); ini = -1; }
    }
  }
  // lados verticais (oeste/leste)
  for (const [i, iv, dx] of [[i1, i1, 1], [i2, i2 + 1, -1]]) {
    let ini = -1;
    for (let j = j1; j <= j2 + 1; j++) {
      const ok = j <= j2 && minha(i, j) && L.eV[iv + j * (W + 1)] !== 0;
      if (ok && ini < 0) ini = j;
      if (!ok && ini >= 0) { I.add('caixa', iv * C + dx * e, A / 2, ((ini + j) / 2) * C, 0.02, A, (j - ini) * C, 0, COR); ini = -1; }
    }
  }
}

// ---------------------------------------------------------------------
// MÓVEIS POR AMBIENTE
// ---------------------------------------------------------------------
export function mobiliar(s, I) {
  const R = maiorRet(s);
  const w = R.x2 - R.x1, d = R.z2 - R.z1, area = w * d;
  const cx = (R.x1 + R.x2) / 2, cz = (R.z1 + R.z2) / 2;
  const nome = s.nome || '';
  const Lc = local(R);
  // cadeira olhando para a frente (−f): rotação depende do eixo
  const frenteX = w >= d;
  const rotAluno = frenteX ? -Math.PI / 2 : Math.PI; // cadeira com encosto para trás (+f)

  if (s.tipo === 'aula' && area > 12) {
    // quadro branco + mesa do professor + ilhas de 8 lugares (foto da turma, 2026)
    const qL = Math.min(4.8, Lc.L - 1.6);
    Lc.put(I, 'caixa', 0.1, Lc.L / 2, 1.5, 0.04, qL + 0.12, 1.32, '#6B7280');
    Lc.put(I, 'caixa', 0.13, Lc.L / 2, 1.5, 0.03, qL, 1.2, '#FFFFFF');
    Lc.put(I, 'caixa', 1.6, Lc.L * 0.72, 0.38, 0.75, 1.5, 0.76, '#8C6A4A');
    // relógio na parede da frente
    const lr = Lc.L * 0.88;
    const [rx, rz] = frenteX ? [R.x1 + 0.1, R.z1 + lr] : [R.x1 + lr, R.z1 + 0.1];
    I.add('disco', rx, 2.05, rz, 0.36, 0.36, 0.04, frenteX ? Math.PI / 2 : 0, '#2B2F36');
    I.add('disco', rx + (frenteX ? 0.015 : 0), 2.05, rz + (frenteX ? 0 : 0.015), 0.31, 0.31, 0.04, frenteX ? Math.PI / 2 : 0, '#FAFAFA');
    ilhas(I, R, Lc, frenteX);
    rodapeCinza(I, s, R);
    return;
  }

  if (s.tipo === 'saida') {
    // porta de vidro aberta na parede leste do Bloco D (por dentro: lanchonete; por fora: pátio)
    // por fora, tudo fica um pouco à frente da fachada (a parede tem espessura e janelas)
    const dentro = s.nivel < 0, lado = dentro ? -1 : 1, xw = dentro ? R.x2 : R.x1 + 0.2;
    const z1 = R.z1 + 0.05, z2 = R.z2 - 0.05, zc = (z1 + z2) / 2, lg = z2 - z1;
    if (!dentro) {                                                                                   // vão aberto: vê-se a lanchonete
      I.add('caixa', xw + 0.1, 1.2, zc, 0.04, 2.4, lg, 0, '#F2E3C6');
      I.add('caixa', xw + 0.14, 0.5, zc, 0.06, 1.0, lg - 0.9, 0, '#B5653A');                // balcão
      I.add('caixa', xw + 0.14, 1.75, zc, 0.04, 0.5, lg - 0.9, 0, '#FFD23F');               // cardápio
    }
    for (const z of [z1, z2]) I.add('caixa', xw, 1.2, z, 0.22, 2.4, 0.12, 0, '#E5E7EB');      // batentes
    I.add('caixa', xw, 2.45, zc, 0.22, 0.14, lg + 0.12, 0, '#E5E7EB');                       // verga
    for (const k of [-1, 1]) {                                                               // folhas de vidro abertas (90°)
      const zf = zc + k * (lg / 2 - 0.08);
      I.add('caixa', xw + lado * 0.55, 1.1, zf, 0.95, 2.15, 0.03, 0, '#BFD9E8');
      I.add('caixa', xw + lado * 0.55, 0.06, zf, 0.95, 0.12, 0.06, 0, '#6B7280');
      I.add('caixa', xw + lado * 0.55, 2.15, zf, 0.95, 0.07, 0.06, 0, '#6B7280');
      I.add('caixa', xw + lado * 1.02, 1.1, zf, 0.06, 2.15, 0.06, 0, '#6B7280');
    }
    I.add('caixa', xw + lado * 0.12, 2.75, zc, 0.04, 0.28, 0.7, 0, '#16A34A');               // placa verde "saída"
    I.add('caixa', xw + lado * 0.145, 2.75, zc, 0.01, 0.12, 0.4, 0, '#FFFFFF');
    if (!dentro) for (let k = 0; k < 4; k++) I.add('caixa', xw + 0.4 + k * 0.5, 0.012, zc, 0.4, 0.02, lg + 0.4, 0, '#C9BBB2'); // piso da soleira
    return;
  }

  if (s.tipo === 'lab') {
    if (/mec[âa]nica|usinagem/i.test(nome)) {
      // tornos e fresadoras (laboratório de usinagem modernizado em 2026)
      grade(R, 3.8, 3.2, 2.2, (x, z, a, b) => {
        const torno = (a + b) % 2 === 0;
        I.add('caixa', x, 0.45, z, torno ? 2.2 : 1.4, 0.9, 0.9, 0, '#8D99AE');
        I.add('caixa', x, 0.95, z, torno ? 2.3 : 1.5, 0.1, 1.0, 0, '#5C677D');
        if (torno) {
          I.add('caixa', x - 0.8, 1.35, z, 0.6, 0.7, 0.8, 0, '#2E5BD8');
          I.add('cilindro', x - 0.4, 1.3, z, 0.3, 0.25, 0.3, 0, '#1F2937');
          I.add('caixa', x + 0.9, 1.4, z + 0.35, 0.35, 0.5, 0.15, 0, LARANJA);
        } else {
          I.add('caixa', x, 1.75, z - 0.25, 0.7, 1.5, 0.5, 0, '#2E5BD8');
          I.add('caixa', x + 0.45, 1.6, z, 0.3, 0.4, 0.2, 0, LARANJA);
        }
      });
      for (let x = R.x1 + 1.5; x < R.x2 - 1; x += 2.4) mesa(I, x, R.z1 + 0.6, 2.1, 0.8, '#9CA3AF', 0.9);
      return;
    }
    if (/el[ée]trica/i.test(nome)) {
      grade(R, 3.2, 2.8, 1.7, (x, z) => {
        mesa(I, x, z, 2.2, 0.85, '#B6BFCC', 0.9);
        I.add('caixa', x, 1.55, z - 0.35, 1.9, 1.2, 0.08, 0, '#E5E7EB');
        for (let k = -3; k <= 3; k++) I.add('caixa', x + k * 0.25, 1.6, z - 0.3, 0.12, 0.22, 0.06, 0, k % 2 ? '#374151' : LARANJA);
        cadeira(I, x - 0.5, z + 0.75, 0, PRETO); cadeira(I, x + 0.5, z + 0.75, 0, PRETO);
      });
      return;
    }
    if (/hidr[áa]ulica/i.test(nome)) {
      grade(R, 3.0, 3.2, 1.5, (x, z, a) => {
        mesa(I, x, z, 2.0, 0.9, '#B6BFCC', 0.9);
        I.add('cilindro', x + 0.6, 0.8, z - 0.9, 0.7, 1.6, 0.7, 0, a % 2 ? '#3B82F6' : '#60A5FA');
        I.add('caixa', x - 0.2, 1.5, z - 0.9, 1.4, 0.08, 0.08, 0, '#9CA3AF');
      });
      return;
    }
    // laboratórios de informática / robótica: bancadas brancas, monitores, cadeiras pretas
    const robo = /rob[óo]tica/i.test(nome);
    for (let z = R.z1 + 1.3; z < R.z2 - 0.8; z += 2.3) {
      for (let x = R.x1 + 1.6; x < R.x2 - 1.2; x += 2.8) {
        mesa(I, x, z, 2.6, 0.8, '#F3F4F6', 0.78);
        if (robo) {
          I.add('caixa', x - 0.6, 0.9, z, 0.35, 0.2, 0.3, 0, LARANJA);
          I.add('caixa', x + 0.5, 0.9, z, 0.3, 0.2, 0.35, 0, '#2E5BD8');
          I.add('cilindro', x - 0.6, 0.83, z + 0.18, 0.12, 0.06, 0.12, 0, '#111827');
        } else { monitor(I, x - 0.6, z - 0.2, 0); monitor(I, x + 0.6, z - 0.2, 0); }
        cadeira(I, x - 0.6, z + 0.65, 0, PRETO); cadeira(I, x + 0.6, z + 0.65, 0, PRETO);
      }
    }
    return;
  }

  if (s.tipo === 'biblioteca') {
    for (let z = R.z1 + 1.2; z < R.z2 - 3; z += 1.7) for (let x = R.x1 + 1.6; x < cx; x += 2.5) {
      I.add('caixa', x, 0.9, z, 2.1, 1.8, 0.45, 0, '#8C5A3C');
      for (let k = 0; k < 3; k++) I.add('caixa', x, 0.35 + k * 0.55, z, 1.95, 0.32, 0.47, 0, ['#2E5BD8', '#E4572E', '#2BAE66'][k]);
    }
    grade({ x1: cx, z1: R.z1, x2: R.x2, z2: R.z2 }, 2.6, 2.6, 1.6, (x, z) => {
      I.add('cilindro', x, 0.72, z, 1.2, 0.05, 1.2, 0, '#F3F4F6');
      I.add('cilindro6', x, 0.36, z, 0.12, 0.72, 0.12, 0, '#6B7280');
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; cadeira(I, x + Math.sin(a) * 0.85, z + Math.cos(a) * 0.85, a, PRETO); }
    });
    planta(I, R.x2 - 0.6, R.z1 + 0.6);
    return;
  }

  if (s.tipo === 'banheiro') {
    const comprido = w >= d;
    const lado = comprido ? w : d;
    const n = Math.max(1, Math.floor((lado - 0.4) / 1.05));
    for (let k = 0; k < n; k++) {
      const t = 0.3 + k * 1.05;
      const x = comprido ? R.x1 + t + 0.5 : R.x1 + 0.75, z = comprido ? R.z1 + 0.75 : R.z1 + t + 0.5;
      I.add('caixa', x, 0.22, z, 0.42, 0.44, 0.42, 0, '#FFFFFF');
      if (n > 1) {
        const px = comprido ? R.x1 + t : R.x1 + 0.8, pz = comprido ? R.z1 + 0.8 : R.z1 + t;
        I.add('caixa', px, 1.0, pz, comprido ? 0.04 : 1.5, 1.8, comprido ? 1.5 : 0.04, 0, '#A5B4FC');
      }
    }
    if (Math.min(w, d) > 2.2) {
      const x = comprido ? cx : R.x2 - 0.35, z = comprido ? R.z2 - 0.35 : cz;
      I.add('caixa', x, 0.85, z, comprido ? Math.min(2.4, w - 1) : 0.55, 0.12, comprido ? 0.55 : Math.min(2.4, d - 1), 0, '#F9FAFB');
      I.add('caixa', comprido ? x : x + 0.25, 1.6, comprido ? z + 0.25 : z, comprido ? Math.min(2.2, w - 1.2) : 0.03, 0.8, comprido ? 0.03 : Math.min(2.2, d - 1.2), 0, '#BFDBFE');
    }
    return;
  }

  if (s.tipo === 'vestiario') {
    I.add('caixa', cx, 0.25, cz, w > d ? w - 2 : 0.45, 0.45, w > d ? 0.45 : d - 2, 0, '#8C6A4A');
    for (let t = (w > d ? R.x1 : R.z1) + 0.6; t < (w > d ? R.x2 : R.z2) - 0.5; t += 0.55)
      I.add('caixa', w > d ? t : R.x2 - 0.3, 0.95, w > d ? R.z1 + 0.3 : t, 0.5, 1.9, 0.5, 0, t % 1.1 < 0.55 ? '#2E5BD8' : '#3B6CE0');
    return;
  }

  if (s.tipo === 'comida') {
    if (/pra[çc]a/i.test(nome)) {
      grade(R, 2.8, 2.8, 1.6, (x, z) => {
        I.add('cilindro', x, 0.74, z, 1.1, 0.05, 1.1, 0, '#FFFFFF');
        I.add('cilindro6', x, 0.37, z, 0.1, 0.74, 0.1, 0, '#6B7280');
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; cadeira(I, x + Math.sin(a) * 0.8, z + Math.cos(a) * 0.8, a, k % 2 ? LARANJA : '#2E5BD8'); }
      });
      return;
    }
    if (/lanchonete|bar/i.test(nome)) {
      I.add('caixa', R.x2 - 0.45, 0.55, cz, 0.6, 1.1, d - 1, 0, '#1E4FBF');
      I.add('caixa', R.x2 - 0.45, 1.12, cz, 0.75, 0.05, d - 0.8, 0, '#F3F4F6');
      I.add('caixa', R.x1 + 0.35, 1.0, cz, 0.5, 2.0, d - 1.2, 0, '#D1D5DB');
      return;
    }
    I.add('caixa', R.x1 + 0.4, 0.45, cz, 0.6, 0.9, Math.max(0.6, d - 1), 0, '#C0C7D0');
    if (area > 8) mesa(I, cx + 0.3, cz, 1.2, 0.8, '#F3F4F6');
    I.add('caixa', R.x2 - 0.45, 0.9, R.z1 + 0.5, 0.65, 1.8, 0.65, 0, '#E5E7EB');
    return;
  }

  if (s.id === 'e0-auditorio') {
    // fileiras de poltronas voltadas para o palco (norte)
    for (let z = R.z1 + 2.4; z < R.z2 - 4.2; z += 0.95) {
      for (let x = R.x1 + 1.4; x < R.x2 - 1.2; x += 0.62) {
        if (Math.abs(x - (R.x1 + R.x2) / 2) < 0.7) continue; // corredor central
        I.add('caixa', x, 0.42, z, 0.52, 0.12, 0.48, 0, '#7B2D8E');
        I.add('caixa', x, 0.72, z + 0.24, 0.52, 0.6, 0.1, 0, '#6A2479');
      }
    }
    return;
  }
  if (s.id === 'e0-palco') {
    I.add('caixa', cx, 1.35, R.z1 + 0.2, Math.min(7, w - 1), 2.0, 0.06, 0, '#FFFFFF');
    I.add('caixa', cx + 1.5, 0.55, cz + 1, 0.6, 1.1, 0.5, 0, '#8C6A4A');
    return;
  }

  // quadra e arquibancadas: montadas em ginasio.js (a partir das fotos)
  if (s.tipo === 'quadra' || s.tipo === 'arquibancada') return;

  if (s.tipo === 'servico') {
    if (/for[çc]a|transformador/i.test(nome)) {
      for (let x = R.x1 + 0.8; x < R.x2 - 0.5; x += 1.0) I.add('caixa', x, 1.0, R.z1 + 0.4, 0.8, 2.0, 0.6, 0, '#9CA3AF');
      if (/transformador/i.test(nome)) I.add('caixa', cx, 1.0, cz + 0.5, 1.6, 2.0, 1.2, 0, '#6B7280');
      return;
    }
    if (/bombas/i.test(nome)) { I.add('cilindro', cx, 0.6, cz, 1.0, 1.2, 1.0, 0, '#3B82F6'); I.add('cilindro', cx, 0.6, cz + 1.4, 1.0, 1.2, 1.0, 0, '#3B82F6'); return; }
    if (s.id.startsWith('c1-dep')) {
      // depósito embaixo da arquibancada: prateleiras na parede do fundo (sul), material esportivo
      const r = rng(s.idx * 31);
      for (let x = R.x1 + 0.7; x < R.x2 - 0.5; x += 1.3) {
        I.add('caixa', x, 1.0, R.z2 - 0.35, 1.1, 2.0, 0.5, 0, '#A3ACB9');
        for (let k = 0; k < 3; k++) if (r() > 0.35) I.add('bola', x + (r() - 0.5) * 0.5, 0.45 + k * 0.62, R.z2 - 0.35, 0.24, 0.24, 0.24, 0, k % 2 ? '#F2F2F2' : '#E8742A');
      }
      if (w > 2.5) {
        for (let k = 0; k < 4; k++) I.add('caixa', R.x1 + 0.9, 0.06 + k * 0.12, cz, 1.2, 0.1, 0.9, 0, '#2E5BA8');   // colchonetes
        I.add('cilindro', R.x2 - 0.6, 0.18, cz + 0.2, 0.35, 1.4, 0.35, Math.PI / 2, '#F3F4F6');              // rede de vôlei enrolada
      }
      return;
    }
    if (area > 4) {
      const r = rng(s.idx * 31);
      for (let x = R.x1 + 0.7; x < R.x2 - 0.5; x += 1.3) {
        I.add('caixa', x, 1.0, R.z1 + 0.35, 1.1, 2.0, 0.5, 0, '#A3ACB9');
        for (let k = 0; k < 3; k++) if (r() > 0.35) I.add('caixa', x + (r() - 0.5) * 0.5, 0.35 + k * 0.62, R.z1 + 0.35, 0.4, 0.3, 0.35, 0, '#C8A165');
      }
    }
    return;
  }

  if (s.tipo === 'adm' || s.tipo === 'atendimento' || s.tipo === 'saude') {
    if (/reuni/i.test(nome)) {
      const ln = Math.max(1.2, Math.min(w, d) - 2.2 > 0 ? (w > d ? w - 2.4 : d - 2.4) : 1.2);
      I.add('caixa', cx, 0.74, cz, w > d ? ln : 1.1, 0.06, w > d ? 1.1 : ln, 0, '#8C6A4A');
      for (let t = -ln / 2 + 0.4; t <= ln / 2 - 0.4; t += 0.8) {
        if (w > d) { cadeira(I, cx + t, cz - 0.85, Math.PI, PRETO); cadeira(I, cx + t, cz + 0.85, 0, PRETO); }
        else { cadeira(I, cx - 0.85, cz + t, -Math.PI / 2, PRETO); cadeira(I, cx + 0.85, cz + t, Math.PI / 2, PRETO); }
      }
      return;
    }
    if (/^sala de ti/i.test(nome)) {
      for (let x = R.x1 + 0.5; x < R.x2 - 0.3; x += 0.7) I.add('caixa', x, 1.0, R.z1 + 0.45, 0.6, 2.0, 0.8, 0, '#111827');
      mesa(I, cx, R.z2 - 0.8, Math.min(2, w - 0.6), 0.7); monitor(I, cx, R.z2 - 0.95, Math.PI);
      return;
    }
    if (s.tipo === 'atendimento') {
      const lb = Math.min(w, 4.5);
      I.add('caixa', cx, 0.55, cz + 0.6, lb, 1.1, 0.5, 0, AZUL);
      I.add('caixa', cx, 1.12, cz + 0.6, lb + 0.1, 0.05, 0.7, 0, '#F3F4F6');
      for (let t = -lb / 2 + 0.7; t < lb / 2; t += 1.4) { monitor(I, cx + t, cz + 0.4, 0); cadeira(I, cx + t, cz - 0.1, Math.PI, PRETO); }
      I.add('caixa', cx, 1.0, R.z1 + 0.35, Math.min(w - 0.6, 3), 2.0, 0.5, 0, '#D1D5DB');
      return;
    }
    if (s.tipo === 'saude' && /consulta|coleta|vacina|acuidade|eeg|espiro|audio/i.test(nome)) {
      I.add('caixa', R.x1 + 0.5, 0.4, cz, 0.7, 0.75, Math.min(1.9, d - 0.6), 0, '#FFFFFF');
      I.add('caixa', R.x1 + 0.5, 0.8, cz, 0.68, 0.08, Math.min(1.85, d - 0.7), 0, '#93C5FD');
      mesa(I, R.x2 - 0.6, cz, 0.7, 1.2); cadeira(I, R.x2 - 1.2, cz, -Math.PI / 2, PRETO);
      return;
    }
    // escritório: mesas brancas com monitor e cadeira preta + armário
    grade(R, 2.4, 2.4, 1.1, (x, z) => { mesa(I, x, z, 1.3, 0.7); monitor(I, x, z - 0.15, 0); cadeira(I, x, z + 0.6, 0, PRETO); });
    if (w > 1.6) I.add('caixa', cx, 0.95, R.z1 + 0.3, Math.min(w - 0.8, 2.4), 1.9, 0.45, 0, '#9CA3AF');
    if (area > 10) planta(I, R.x2 - 0.5, R.z2 - 0.5, 0.8);
    return;
  }

  // corredores com nome: bancos, cadeiras de espera e vasos
  if (s.tipo === 'circulacao' && s.nome) {
    if (/recep[çc][ãa]o sa[úu]de/i.test(nome)) {
      for (let z = R.z1 + 4; z < R.z2 - 3; z += 1.4) for (let x = R.x1 + 2.5; x < R.x1 + 7.5; x += 0.6) I.add('caixa', x, 0.45, z, 0.5, 0.08, 0.5, 0, '#2E5BD8');
      I.add('caixa', R.x2 - 2.5, 0.55, R.z1 + 3, 3.2, 1.1, 0.6, 0, '#F3F4F6');
      planta(I, R.x1 + 1, R.z2 - 1); planta(I, R.x2 - 1, R.z2 - 1);
    } else if (/hall|foyer/i.test(nome)) {
      grade(R, 5, 4, 2.2, (x, z) => I.add('caixa', x, 0.25, z, 1.8, 0.45, 0.5, 0, '#8C6A4A'));
      planta(I, R.x1 + 0.8, R.z1 + 0.8); planta(I, R.x2 - 0.8, R.z1 + 0.8);
    }
  }
}

// ---------------------------------------------------------------------
// EXTERIOR
// ---------------------------------------------------------------------
export function construirExterior(grupo, I, T) {
  const L0 = niveis[0];
  const mat = (tex, rep) => new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
  const grama = new Montador(6), concreto = new Montador(2.4), azulejo = new Montador(2.4), asfalto = new Montador(8), paver = new Montador(1.6);
  const ocupado = new Uint8Array(W * H);
  const marcar = (x1, z1, x2, z2) => {
    for (let j = Math.max(0, Math.floor(z1 / C)); j < Math.min(H, Math.ceil(z2 / C)); j++)
      for (let i = Math.max(0, Math.floor(x1 / C)); i < Math.min(W, Math.ceil(x2 / C)); i++) ocupado[i + j * W] = 1;
  };

  // ---------- chão com relevo ----------
  // Cada célula sem prédio ganha chão na altura do terreno (relevo.js): o pátio de cima
  // em 0, o pátio de baixo em -4,4, as rampas e o barranco inclinados. Onde o chão muda
  // de altura aparece um muro de arrimo (concreto); em cima dele, guarda-corpo.
  const L1 = niveis[-1];
  const N = W * H;
  const chao = new Uint8Array(N);       // 1 = chão externo nesta célula
  const rampa = new Array(N);           // rampa do terreno da célula (ou undefined)
  const yCel = new Float32Array(N);
  const noLote = (k) => L0.sala[k] >= 0 || L1.sala[k] >= 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = i + j * W, a = L0.sala[k], b = L1.sala[k];
    const t = terrenoEm((i + 0.5) * C, (j + 0.5) * C);
    yCel[k] = t.y;
    if (t.tipo === 'rampa') rampa[k] = t.rampa;
    if (a === 0 || b === 0 || (a === -1 && b === -1)) chao[k] = 1;
  }
  // altura de um canto da célula (rampas ficam lisas; o resto é plano)
  const yCanto = (k, x, z) => (rampa[k] ? alturaRampa(rampa[k], x, z) : yCel[k]);
  const desc = (k) => (noLote(k) ? 0.03 : 0.06);
  /** quadrilátero qualquer (4 cantos [x,y,z] em volta) num Montador */
  const quad = (m, a, b, c, d, hex) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    m.face(a, u, v, n, hex);
    // o canto c pode não estar no plano (rampa torcida): corrige com o 2º triângulo
    const t = m.pos.length;
    m.pos[t - 6] = c[0]; m.pos[t - 5] = c[1]; m.pos[t - 4] = c[2];   // vértice 2 do 2º triângulo
    m.pos[t - 12] = c[0]; m.pos[t - 11] = c[1]; m.pos[t - 10] = c[2]; // vértice 2 do 1º triângulo
  };
  // vizinhança fora da grade
  grama.chao(-260, -260, 420, 0, -0.06, '#7FB069');
  grama.chao(-260, H * C, 420, 330, -0.06, '#7FB069');
  grama.chao(-260, 0, 0, H * C, -0.06, '#7FB069');
  grama.chao(W * C, 0, 420, H * C, -0.06, '#7FB069');

  // calçada em volta dos prédios (1,2 m), no chão de cada lado (em cima ou embaixo)
  const predio = (k) => (L0.sala[k] > 0 && !salas[L0.sala[k] - 1].externo && !L0.vao[k]) || L1.sala[k] > 0;
  const dist = new Uint8Array(N).fill(255);
  const fila = [];
  for (let k = 0; k < N; k++) if (predio(k)) { dist[k] = 0; fila.push(k); }
  for (let h = 0; h < fila.length; h++) {
    const k = fila[h]; if (dist[k] >= 30) continue;
    const i = k % W, j = (k - i) / W;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
      const k2 = ii + jj * W;
      if (dist[k2] === 255 && chao[k2] && noLote(k2)) { dist[k2] = dist[k] + 1; fila.push(k2); }
    }
  }
  const calcada = (k) => chao[k] && noLote(k) && dist[k] <= 3 && !rampa[k];
  // células planas: faixas por linha com a mesma altura; rampas: uma por célula
  for (let j = 0; j < H; j++) {
    let i = 0;
    while (i < W) {
      const k = i + j * W;
      if (!chao[k]) { i++; continue; }
      if (rampa[k]) {
        const x1 = i * C, x2 = x1 + C, z1 = j * C, z2 = z1 + C, d = desc(k);
        quad(grama, [x1, yCanto(k, x1, z2) - d, z2], [x2, yCanto(k, x2, z2) - d, z2], [x2, yCanto(k, x2, z1) - d, z1], [x1, yCanto(k, x1, z1) - d, z1], rampa[k].anda ? '#9BD27F' : '#8CC26E');
        i++; continue;
      }
      const tipo = (kk) => `${yCel[kk].toFixed(3)}|${desc(kk)}|${calcada(kk) ? 1 : 0}`;
      const tk = tipo(k);
      let e = i; while (e + 1 < W && chao[k + e + 1 - i] && !rampa[k + e + 1 - i] && tipo(k + e + 1 - i) === tk) e++;
      if (calcada(k)) {
        concreto.chao(i * C, j * C, (e + 1) * C, (j + 1) * C, yCel[k] + 0.005, '#E4E1DA');
        for (let ii = i; ii <= e; ii++) ocupado[ii + j * W] = 1;
      } else grama.chao(i * C, j * C, (e + 1) * C, (j + 1) * C, yCel[k] - desc(k), noLote(k) ? '#9BD27F' : '#7FB069');
      i = e + 1;
    }
  }
  // muros de arrimo e faces de terra entre alturas diferentes; guarda-corpo em cima
  const muro = new Montador(2);
  const baseDe = (k) => {
    if (chao[k]) return null;                          // (chão: usa o canto)
    if (L1.sala[k] > 0) return undefined;              // sala de baixo: as paredes dela cuidam
    if (L0.esc[k] === 1) return L0.alt[k];             // lance enterrado no barranco (galeria coberta): arrimo até o degrau
    if (L0.sala[k] > 0) return salas[L0.sala[k] - 1].y; // prédio do térreo direto na terra
    return undefined;
  };
  const altLado = (k, x, z) => { if (chao[k]) return yCanto(k, x, z) - (calcada(k) ? -0.005 : desc(k)); const b = baseDe(k); return b === undefined ? null : b; };
  const andaPatio = (k) => (L0.sala[k] === 0 && L0.anda[k]) || (L1.sala[k] === 0 && L1.anda[k]);
  const guarda = (ax, az, bx, bz, y) => {
    const len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az);
    for (const yy of [1.05, 0.55]) I.add('caixa', (ax + bx) / 2, y + yy, (az + bz) / 2, 0.05, 0.05, len + 0.02, rot, '#4B5563');
    if ((Math.round(ax / C) + Math.round(az / C)) % 4 === 0) I.add('caixa', ax, y + 0.55, az, 0.06, 1.1, 0.06, 0, '#4B5563');
  };
  for (const [o, di, dj] of [['v', 1, 0], ['h', 0, 1]]) {
    for (let j = 0; j < H - dj; j++) for (let i = 0; i < W - di; i++) {
      const p = i + j * W, q = p + di + dj * W;
      if (!chao[p] && !chao[q]) continue;
      // pontas da aresta comum
      const ax = (i + 1) * C * di + i * C * dj, az = j * C * di + (j + 1) * C * dj;
      const bx = ax + C * dj, bz = az + C * di;
      const pa = altLado(p, ax, az), pb = altLado(p, bx, bz), qa = altLado(q, ax, az), qb = altLado(q, bx, bz);
      if (pa === null || qa === null) continue;
      const dif = Math.max(Math.abs(pa - qa), Math.abs(pb - qb));
      if (dif < 0.02) continue;
      const forte = dif > 0.3;
      const hex = forte ? '#B8B2A7' : '#8CC26E';
      // face vertical entre as duas alturas (trapézio), voltada para o lado mais baixo
      const altoP = pa + pb > qa + qb;
      const [ha, hb, la, lb] = altoP ? [pa, pb, qa, qb] : [qa, qb, pa, pb];
      const m = forte ? muro : grama;
      // a face olha para o lado baixo: +x/+z se o alto é p, senão -x/-z (ordem dos cantos decide)
      const vira = (o === 'v') === altoP;   // 'v' + alto em p: a ordem a→b (+z) com "cima" olharia para -x
      if (vira) quad(m, [bx, lb, bz], [ax, la, az], [ax, ha, az], [bx, hb, bz], hex);
      else quad(m, [ax, la, az], [bx, lb, bz], [bx, hb, bz], [ax, ha, az], hex);
      if (forte) {
        const kAlto = altoP ? p : q;
        // coroamento do muro e guarda-corpo do lado de cima, se ali se anda
        if (chao[kAlto]) {
          const ym = (ha + hb) / 2;
          if (o === 'v') muro.caixa(ax - 0.08, ym - 0.02, az, ax + 0.08, ym + 0.12, bz, '#CFC9BE');
          else muro.caixa(ax, ym - 0.02, az - 0.08, bx, ym + 0.12, az + 0.08, '#CFC9BE');
          if (andaPatio(kAlto) && L0.esc[altoP ? q : p] !== 1) guarda(ax, az, bx, bz, ym + 0.12);   // (escada: o corrimão é de escadas.js)
        }
      }
    }
  }
  // arrimo atrás das paredes das salas de baixo: onde a sala de baixo encosta no chão de cima
  // (terreno ou prédio do térreo sem nada embaixo), a terra ganha uma face no plano da parede.
  // Fica escondida dentro da parede; quando a vista em corte some a parte alta da parede,
  // aparece o arrimo em vez de uma fresta para o céu.
  const altoTerra = (k, x, z) => {
    if (L1.sala[k] > 0) return null;
    if (chao[k]) return yCanto(k, x, z);
    if (L0.sala[k] > 0 && !L0.vao[k] && !L0.esc[k] && salas[L0.sala[k] - 1].tipo !== 'vazio') return salas[L0.sala[k] - 1].y;
    return null;
  };
  for (const [o, di, dj] of [['v', 1, 0], ['h', 0, 1]]) {
    for (let j = 0; j < H - dj; j++) for (let i = 0; i < W - di; i++) {
      const p = i + j * W, q = p + di + dj * W;
      const baixoP = L1.sala[p] > 0, baixoQ = L1.sala[q] > 0;
      if (baixoP === baixoQ) continue;
      const ax = (i + 1) * C * di + i * C * dj, az = j * C * di + (j + 1) * C * dj;
      const bx = ax + C * dj, bz = az + C * di;
      const kB = baixoP ? p : q, kA = baixoP ? q : p;
      const ha = altoTerra(kA, ax, az), hb = altoTerra(kA, bx, bz);
      if (ha === null || hb === null) continue;
      const yl = salas[L1.sala[kB] - 1].y;
      if (Math.min(ha, hb) - yl < 0.3) continue;
      const altoP = kA === p;
      const vira = (o === 'v') === altoP;
      if (vira) quad(muro, [bx, yl, bz], [ax, yl, az], [ax, ha, az], [bx, hb, bz], '#B8B2A7');
      else quad(muro, [ax, yl, az], [bx, yl, bz], [bx, hb, bz], [ax, ha, az], '#B8B2A7');
    }
  }
  { const mm = muro.malha(new THREE.MeshLambertMaterial({ map: T.concreto, vertexColors: true }), { sombra: true }); if (mm) grupo.add(mm); }

  // laje de fundação sob os prédios do térreo que não têm nada embaixo: quando a vista em
  // corte esconde o prédio inteiro (você no pátio de baixo, ao lado dele), aparece a laje
  // em vez de um buraco para o céu
  for (let j = 0; j < H; j++) {
    let i = 0;
    while (i < W) {
      const k = i + j * W, v = L0.sala[k];
      const temLaje = (kk) => !chao[kk] && L0.sala[kk] > 0 && !L0.vao[kk] && !L0.esc[kk] && L1.sala[kk] < 0 && salas[L0.sala[kk] - 1].tipo !== 'vazio';
      if (!temLaje(k)) { i++; continue; }
      const y = salas[v - 1].y;
      let e = i; while (e + 1 < W && temLaje(k + e + 1 - i) && salas[L0.sala[k + e + 1 - i] - 1].y === y) e++;
      concreto.chao(i * C, j * C, (e + 1) * C, (j + 1) * C, y - 0.05, '#BDB7AC');
      i = e + 1;
    }
  }

  // caminhos (calçadas internas)
  const caminho = (x1, z1, x2, z2) => { concreto.chao(x1, z1, x2, z2, alturaTerreno((x1 + x2) / 2, (z1 + z2) / 2) + 0.008, '#E4E1DA'); marcar(x1, z1, x2, z2); };
  caminho(103.2, 65.8, 108.8, 69.2);  // Bloco B (rampa norte) -> Bloco D
  caminho(126.3, 81.6, 130.4, 85.6);  // foyer do auditório
  caminho(127.8, 85.6, 132.2, 101.2); // auditório -> portão do auditório
  caminho(80, 98.6, 128, 101.2);      // faixa junto ao gradil
  // lanchonete (porta na parede leste do Bloco D) -> galeria coberta do auditório, contornando os camarins
  caminho(117.5, 53.7, 125.2, 56.0);
  caminho(123.0, 56.0, 125.2, 61.4);
  caminho(125.2, 59.8, 127.6, 61.4);

  // entrada principal: piso azul + marquise
  azulejo.chao(103.2, 95.2, 113.2, 101.2, 0.012, '#2F5FC4');
  marcar(103.2, 95.2, 113.2, 101.2);

  // pátio de paver na frente do ginásio, até a cobertura metálica (Street View 2019/2025), sem carros
  const PAVER = '#C9BBB2', PAVER_VERM = '#A9564B';
  paver.chao(42, 82.6, 84.1, 101.3, 0.007, PAVER);
  paver.chao(73.6, 79.9, 84.1, 82.6, 0.007, PAVER);
  marcar(42, 79.9, 84.1, 101.3);
  for (const x of [74.2, 82.2]) paver.chao(x, 80.4, x + 0.3, 101.3, 0.009, PAVER_VERM);        // faixa até a marquise
  paver.chao(66.8, 99.9, 84.1, 100.2, 0.009, PAVER_VERM);                                       // faixa junto ao gradil
  paver.chao(66.8, 93.5, 74.2, 93.75, 0.009, PAVER_VERM);                                       // faixa em frente ao estacionamento

  // entrada ao lado do ginásio (foto real, 2026): marquise com platibanda escura e o letreiro
  // "Sistema Fiep | SESI SENAI IEL" em duas faces; a da direita é mais azulada e fica um pouco recuada
  const ESC = '#24283A', ESC_AZ = '#25324D';
  const cob = new Montador(2);
  cob.caixa(73.3, 3.1, 79.8, 86.4, 3.22, 86.95, '#2E3240', { base: true });  // forro
  cob.caixa(73.3, 3.1, 86.6, 79.8, 4.55, 86.95, ESC);                         // face da esquerda
  cob.caixa(79.8, 3.1, 86.25, 86.4, 4.55, 86.6, ESC_AZ);                      // face da direita
  cob.caixa(73.3, 3.1, 79.8, 73.6, 4.55, 86.6, ESC);                          // laterais
  cob.caixa(86.1, 3.1, 79.8, 86.4, 4.55, 86.25, ESC_AZ);                          // encosta na entrada do Bloco A/B
  cob.caixa(73.3, 4.45, 79.8, 86.4, 4.55, 86.6, '#3A3F4D');                   // tampa
  const mc = cob.malha(new THREE.MeshLambertMaterial({ vertexColors: true }), { sombra: true }); if (mc) grupo.add(mc);
  // a placa cobre a face inteira (fundo da mesma cor), para não aparecer um "quadro" mais claro
  const letreiro = (x1, x2, z, fundo) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, 1.45), new THREE.MeshBasicMaterial({ map: texturaLetreiro(fundo, (x2 - x1) / 1.45) }));
    m.position.set((x1 + x2) / 2, 3.825, z); grupo.add(m);
  };
  letreiro(73.3, 79.8, 86.96, '#1E2231');
  letreiro(79.8, 86.4, 86.61, '#1F2A42');
  for (const x of [80.3, 83.9]) I.add('cilindro', x, 1.55, 85.9, 0.2, 3.1, 0.2, 0, '#F3F4F6');      // colunas brancas
  // ao fundo, a entrada do ginásio: fachada de vidro escuro com as portas abertas no meio
  for (const [x1, x2] of [[73.6, 74.6], [78.2, 79.7]]) {
    I.add('caixa', (x1 + x2) / 2, 1.55, 82.03, x2 - x1, 3.1, 0.06, 0, '#1E2530');
    for (const x of [x1, x2]) I.add('caixa', x, 1.55, 82.07, 0.07, 3.1, 0.09, 0, '#3B4250');
  }
  // bandeira de vento azul (wind banner) junto à entrada
  I.add('cilindro', 79.2, 1.6, 87.6, 0.05, 3.2, 0.05, 0, '#D1D5DB');
  I.add('caixa', 79.5, 1.9, 87.6, 0.55, 2.3, 0.03, 0, '#3BA6E0');
  I.add('cilindro', 79.2, 0.06, 87.6, 0.5, 0.12, 0.5, 0, '#1F2937');

  // estacionamento do SENAI (sem carros), cercado pelo gradil preto de tela, ao lado da porta do ginásio
  const gradilPreto = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), rot = Math.atan2(x2 - x1, z2 - z1);
    const dx = (x2 - x1) / len, dz = (z2 - z1) / len;
    for (let t = 0; t <= len; t += 0.2) I.add('caixa', x1 + dx * t, 1.0, z1 + dz * t, 0.025, 2.0, 0.025, 0, '#2B2F36');
    for (const y of [0.05, 0.7, 1.35, 2.0]) I.add('caixa', (x1 + x2) / 2, y, (z1 + z2) / 2, 0.035, 0.035, len, rot, '#2B2F36');
    for (let t = 0; t <= len + 0.01; t += 2.5) I.add('caixa', x1 + dx * t, 1.1, z1 + dz * t, 0.08, 2.2, 0.08, 0, '#1F2329');
  };
  const EX = 66.6, EZ = 101.3;                                        // vai do ginásio até o gradil da rua
  asfalto.chao(42.4, 82.1, EX, EZ, 0.011, '#5B606B');
  for (let x = 44; x + 2.5 <= EX - 0.5; x += 2.5) {                    // duas fileiras de vagas
    I.add('caixa', x, 0.016, 84.9, 0.1, 0.01, 5, 0, '#F3F4F6');
    I.add('caixa', x, 0.016, 98.4, 0.1, 0.01, 5, 0, '#F3F4F6');
  }
  for (const z of [87.45, 95.85]) I.add('caixa', (42.4 + EX) / 2, 0.016, z, EX - 43, 0.01, 0.1, 0, '#F3F4F6');
  gradilPreto(EX, 82.1, EX, EZ);
  gradilPreto(42.4, EZ, 42.4, 82.1);
  gradilPreto(42.4, EZ, 52.4, EZ);                                     // frente, na Rua Xingu
  gradilPreto(58.4, EZ, EX, EZ);
  for (const x of [52.4, 58.4]) I.add('caixa', x, 1.1, EZ, 0.2, 2.2, 0.2, 0, '#1F2329');
  // portão de correr dos carros (fechado)
  for (let x = 52.6; x <= 58.2; x += 0.14) I.add('caixa', x, 1.0, EZ + 0.15, 0.03, 1.9, 0.03, 0, '#2B2F36');
  for (const y of [0.12, 1.0, 1.95]) I.add('caixa', 55.4, y, EZ + 0.15, 5.8, 0.06, 0.05, 0, '#1F2329');
  I.add('caixa', 54.0, 2.35, EZ + 0.08, 0.05, 2.7, 0.05, 0, '#F3F4F6');
  const pe = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: texturaTexto([{ t: 'E', tam: 150 }], { fundo: AZUL, larg: 200, alt: 200 }) }));
  pe.position.set(54.0, 3.15, EZ + 0.13); grupo.add(pe);
  I.add('caixa', 54.0, 3.15, EZ + 0.1, 0.92, 0.92, 0.04, 0, AZUL);                                       // verso da placa

  // à direita: cerca-viva baixa e correntes amarelas e pretas com cones (como na foto)
  for (let z = 87.4; z <= 93; z += 0.9) I.add('esfera', 84.75, 0.32, z, 0.8, 0.65, 0.8, 0, '#4E8F45');
  const postes = [[83.6, 89.2], [83.6, 92.6], [82.3, 95.6]];
  for (const [x, z] of postes) {
    I.add('cilindro', x, 0.04, z, 0.5, 0.08, 0.5, 0, '#1F2937');
    for (let k = 0; k < 4; k++) I.add('cilindro', x, 0.15 + k * 0.25, z, 0.08, 0.25, 0.08, 0, k % 2 ? '#1F2937' : '#F2C230');
  }
  for (let k = 1; k < postes.length; k++) {
    const [x1, z1] = postes[k - 1], [x2, z2] = postes[k];
    I.add('caixa', (x1 + x2) / 2, 0.78, (z1 + z2) / 2, 0.03, 0.03, Math.hypot(x2 - x1, z2 - z1), Math.atan2(x2 - x1, z2 - z1), '#F2C230');
  }
  for (const [x, z] of [[81.0, 96.6], [83.2, 97.4], [79.6, 97.9]]) {
    I.add('caixa', x, 0.02, z, 0.42, 0.04, 0.42, 0, '#E8590C');
    I.add('cone', x, 0.38, z, 0.34, 0.72, 0.34, 0, '#F06A1C');
    I.add('cilindro', x, 0.42, z, 0.24, 0.1, 0.24, 0, '#F8FAFC');
  }

  // placas azuis (perto do ginásio e no gradil, como nas fotos)
  for (const x of [67.6, 69.6]) I.add('caixa', x, 1.4, 94.6, 0.14, 2.8, 0.14, 0, AZUL);
  I.add('caixa', 68.6, 2.75, 94.6, 2.14, 0.14, 0.14, 0, AZUL);
  const pb = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.5), new THREE.MeshBasicMaterial({ map: texturaTexto([{ t: 'SESI · SENAI', tam: 64 }, { t: 'PATO BRANCO', tam: 52 }, { t: 'Ginásio · Blocos A e B', tam: 34 }], { fundo: '#FFFFFF', cor: AZUL, larg: 512, alt: 400 }), side: THREE.DoubleSide }));
  pb.position.set(68.6, 1.85, 94.6); grupo.add(pb);
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({ map: texturaTexto([{ t: 'SESI · SENAI', tam: 70 }, { t: 'Entrada', tam: 50 }], { fundo: AZUL, larg: 400, alt: 260 }), side: THREE.DoubleSide }));
  pg.position.set(86.4, 1.25, 101.36); grupo.add(pg);

  // ruas: Rua Xingu (planta) e Rua Emílio Denegri (planta); demais do OpenStreetMap
  asfalto.chao(-260, CALCADA[3], 420, CALCADA[3] + 9, -0.02, '#4A4F5C');
  asfalto.chao(160.4, -260, 169.4, CALCADA[3] + 9, -0.019, '#4A4F5C');
  concreto.chao(158.6, -260, 160.4, CALCADA[3], -0.015, '#D9D4CB');
  concreto.chao(169.4, -260, 171.6, CALCADA[3] + 12, -0.015, '#D9D4CB');
  concreto.chao(-260, CALCADA[3] + 9, 420, CALCADA[3] + 11.4, -0.015, '#D9D4CB');
  // calçada de paver da Rua Xingu com faixa vermelha e meio-fio (Street View)
  paver.chao(-260, 102.5, 160.4, CALCADA[3], 0.004, '#BFB4AC');
  paver.chao(-260, 103.0, 160.4, 103.3, 0.006, '#A9564B');
  for (const [a, b] of [[52.4, 58.4], [66.8, 80], [102.5, 108.2], [127.5, 132.5]]) paver.chao(a, 101.3, b, 102.5, 0.006, '#C9BBB2');
  I.add('caixa', 50, 0.07, CALCADA[3] - 0.08, 420, 0.14, 0.16, 0, '#D1D5DB');
  for (let x = -100; x < 260; x += 6) I.add('caixa', x, -0.01, CALCADA[3] + 4.5, 3, 0.02, 0.22, 0, '#F4E7B0');
  for (let z = -60; z < 100; z += 6) I.add('caixa', 164.9, -0.01, z, 0.22, 0.02, 3, 0, '#F4E7B0');
  for (const rua of ENTORNO.ruas) {
    if (rua.pts.some(([x, z]) => x > -40 && x < 200 && z > -25 && z < 150)) continue; // perto do lote: a planta manda
    for (let k = 1; k < rua.pts.length; k++) {
      const [x1, z1] = rua.pts[k - 1], [x2, z2] = rua.pts[k];
      const len = Math.hypot(x2 - x1, z2 - z1); if (len < 0.5) continue;
      const rot = Math.atan2(x2 - x1, z2 - z1);
      I.add('caixa', (x1 + x2) / 2, -0.035, (z1 + z2) / 2, rua.largura + 4, 0.02, len + 2, rot, '#D9D4CB');
      I.add('caixa', (x1 + x2) / 2, -0.025, (z1 + z2) / 2, rua.largura, 0.02, len + rua.largura * 0.6, rot, '#4A4F5C');
    }
  }

  // gradil branco na frente (como na foto) e na lateral da Rua Emílio Denegri
  const portoes = [[42.4, 66.8], [66.8, 80], [102.5, 108.2], [127.5, 132.5]];   // o 1º é o trecho do estacionamento (gradil preto)
  const gradil = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), rot = Math.atan2(x2 - x1, z2 - z1);
    const dx = (x2 - x1) / len, dz = (z2 - z1) / len;
    const yT = (t) => alturaTerreno(x1 + dx * t, z1 + dz * t);           // acompanha o terreno (lateral do auditório)
    for (let t = 0; t <= len; t += 0.16) I.add('caixa', x1 + dx * t, yT(t) + 0.85, z1 + dz * t, 0.035, 1.7, 0.035, 0, '#FFFFFF');
    for (let t = 0; t < len; t += 2.5) {
      const t2 = Math.min(len, t + 2.5), ym = (yT(t) + yT(t2)) / 2;
      for (const y of [0.15, 1.6]) I.add('caixa', x1 + dx * (t + t2) / 2, ym + y, z1 + dz * (t + t2) / 2, 0.06, 0.06, t2 - t, rot, '#FFFFFF');
    }
    for (let t = 0; t <= len; t += 2.5) I.add('caixa', x1 + dx * t, yT(t) + 0.95, z1 + dz * t, 0.1, 1.9, 0.1, 0, '#F3F4F6');
  };
  let x0 = 5.6;
  for (const [a, b] of portoes) { if (a > x0) gradil(x0, 101.3, a, 101.3); x0 = b; for (const x of [a, b]) if (x !== 42.4) I.add('caixa', x, 1.1, 101.3, 0.35, 2.2, 0.35, 0, '#F3F4F6'); }
  gradil(x0, 101.3, 158.4, 101.3);
  gradil(158.4, 58.2, 158.4, 101.3);

  // marquise da entrada principal (Bloco A)
  const marq = new Montador(2);
  marq.caixa(104.8, 2.95, 95.0, 111.6, 3.15, 98.9, '#FFFFFF', { base: true });
  marq.caixa(104.7, 2.85, 98.85, 111.7, 3.45, 99.0, AZUL);
  for (const x of [105.1, 111.3]) marq.caixa(x - 0.12, 0, 98.55, x + 0.12, 2.95, 98.79, '#F3F4F6');
  const mq = marq.malha(new THREE.MeshLambertMaterial({ vertexColors: true }), { sombra: true }); if (mq) grupo.add(mq);
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.56), new THREE.MeshBasicMaterial({ map: texturaTexto(['SESI  ·  SENAI'], { fundo: AZUL, larg: 1024, alt: 88 }) }));
  placa.position.set(108.2, 3.15, 99.01); grupo.add(placa);

  // totem branco com faixa azul (à direita da entrada, como na foto)
  I.add('caixa', 115.2, 2.6, 99.6, 1.3, 5.2, 0.55, 0, '#FFFFFF');
  I.add('caixa', 114.7, 2.6, 99.88, 0.32, 5.2, 0.02, 0, AZUL);
  const tot = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.6), new THREE.MeshBasicMaterial({ map: texturaTexto([{ t: 'SESI', tam: 150 }, { t: 'SENAI', tam: 150 }, { t: 'Pato Branco', tam: 90 }], { fundo: '#FFFFFF', cor: AZUL, larg: 512, alt: 1500 }) }));
  tot.position.set(115.35, 3.4, 99.89); grupo.add(tot);

  // mastros com bandeiras
  [[96.6, '#159947'], [98.0, '#1E4FBF'], [99.4, '#FFFFFF']].forEach(([x, c], k) => {
    I.add('cilindro', x, 4.5, 99.6, 0.1, 9, 0.1, 0, '#E5E7EB');
    I.add('caixa', x + 0.65, 8.3, 99.6, 1.2, 0.8, 0.03, 0, c);
    if (k === 0) I.add('caixa', x + 0.65, 8.3, 99.62, 0.5, 0.35, 0.02, 0, '#F2C94C');
  });

  // palmeiras
  for (const [x, z] of [[101.2, 98.8], [117.5, 98.4], [84.5, 99.2], [122.2, 99.0], [32, 99], [138, 99]]) {
    I.add('cilindro6', x, 2.2, z, 0.32, 4.4, 0.32, 0, '#9C7B54');
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      I.add('caixa', x + Math.sin(a) * 1.0, 4.35, z + Math.cos(a) * 1.0, 0.35, 0.08, 2.2, a, k % 2 ? '#3E8E4A' : '#4FA35A');
    }
  }

  // outdoor "Aqui você encontra soluções em" (junto ao gradil, à esquerda do pátio, como no Street View)
  for (const x of [35.6, 41.4]) I.add('caixa', x, 2.4, 99.4, 0.22, 4.8, 0.22, 0, '#6B7280');
  const outd = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.4), new THREE.MeshBasicMaterial({ map: texturaOutdoor(), side: THREE.DoubleSide }));
  outd.position.set(38.5, 4.6, 99.55); grupo.add(outd);
  I.add('caixa', 38.5, 4.6, 99.45, 7.8, 3.6, 0.12, 0, '#4B5563');

  // caixa d'água (citada na implantação, ao lado do Bloco E)
  const yCx = alturaTerreno(121.6, 49.6);
  for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) I.add('caixa', 121.6 + dx, yCx + 4, 49.6 + dz, 0.25, 8, 0.25, 0, '#9CA3AF');
  I.add('cilindro', 121.6, yCx + 9.6, 49.6, 3.6, 3.4, 3.6, 0, '#E5E7EB');
  I.add('cone', 121.6, yCx + 11.7, 49.6, 3.7, 0.9, 3.7, 0, '#9CA3AF');
  marcar(118, 46, 125, 53);

  // postes de luz nos caminhos
  for (const [x, z] of [[42.6, 90], [83.6, 95], [100.5, 96.2], [116, 96.2], [125.5, 90], [125.5, 99], [102.5, 67.5], [72.4, 84]]) {
    const y0 = alturaTerreno(x, z);
    I.add('cilindro6', x, y0 + 2.5, z, 0.12, 5, 0.12, 0, '#4B5563');
    I.add('caixa', x, y0 + 5.05, z, 0.5, 0.12, 0.25, 0, '#F9FAFB');
  }

  // ---------- vizinhança ----------
  // terreno da SANEPAR (OpenStreetMap): área murada com prédios e reservatórios
  const san = ENTORNO.areas.find((a) => a.nome === 'SANEPAR');
  if (san) {
    const forma = new THREE.Shape(san.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshLambertMaterial({ color: '#B9C98E' }));
    m.rotation.x = -Math.PI / 2; m.position.y = -0.045; m.receiveShadow = true; grupo.add(m);
    I.add('cilindro', -22, 4, 40, 12, 8, 12, 0, '#D6DEE6');
    I.add('cilindro', -22, 8.1, 40, 12.2, 0.3, 12.2, 0, '#9FB3C8');
    I.add('cilindro', -38, 3, 62, 9, 6, 9, 0, '#D6DEE6');
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.4), new THREE.MeshBasicMaterial({ map: texturaTexto(['SANEPAR'], { fundo: '#0E5AA7', larg: 600, alt: 84 }), side: THREE.DoubleSide }));
    pl.position.set(-22, 6, 46.1); grupo.add(pl);
  }
  // prédios mapeados no OpenStreetMap
  for (const p of ENTORNO.predios) {
    const forma = new THREE.Shape(p.pts.map(([x, z]) => new THREE.Vector2(x, z)));
    const g = new THREE.ExtrudeGeometry(forma, { depth: p.altura, bevelEnabled: false });
    g.rotateX(Math.PI / 2); g.translate(0, p.altura, 0);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#E8E2D6' }));
    m.castShadow = m.receiveShadow = true; grupo.add(m);
  }
  // campos do Grêmio Industrial (OpenStreetMap)
  for (const a of ENTORNO.areas.filter((a) => a.tipo === 'pitch')) {
    const forma = new THREE.Shape(a.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshLambertMaterial({ color: '#5FAF5A' }));
    m.rotation.x = -Math.PI / 2; m.position.y = -0.04; grupo.add(m);
  }
  // casas do bairro (casas residenciais genéricas, o OSM não tem os lotes mapeados)
  const casa = (x, z, rot, rr) => {
    const w = 7 + rr() * 4, d = 7 + rr() * 3, h = 2.8 + rr() * 0.6;
    const parede = ['#F5E6C8', '#E8EEF5', '#F3D9C8', '#DDE8D2', '#FFFFFF', '#EED9E4'][Math.floor(rr() * 6)];
    const telha = ['#B45F3C', '#8D4A33', '#9CA3AF', '#A0522D'][Math.floor(rr() * 4)];
    I.add('caixa', x, h / 2, z, w, h, d, rot, parede);
    I.add('prisma', x, h + 1.0, z, w + 0.8, 2.0, d + 0.8, rot, telha);
    I.add('caixa', x + Math.sin(rot) * (d / 2 + 0.02), 1.0, z + Math.cos(rot) * (d / 2 + 0.02), 0.9, 2.0, 0.05, rot, '#7C5A3A');
    if (rr() < 0.6) I.add('esfera', x + Math.cos(rot) * (w / 2 + 2), 1.6, z - Math.sin(rot) * (w / 2 + 2), 2.6, 3, 2.6, 0, '#4C9F50');
  };
  const rr = rng(2024);
  for (let x = -70; x < 250; x += 11 + rr() * 3) { if (Math.abs(x - 165) < 9) continue; casa(x, CALCADA[3] + 18 + rr() * 2, Math.PI, rr); }
  for (let z = -40; z < 100; z += 12 + rr() * 3) casa(184 + rr() * 2, z, -Math.PI / 2, rr);
  for (let x = 60; x < 158; x += 12 + rr() * 3) casa(x, -48 - rr() * 2, 0, rr);
  // mata ao longe (mancha de árvores)
  const rm = rng(77);
  for (let k = 0; k < 140; k++) {
    const x = 190 + rm() * 160, z = -220 + rm() * 120, e = 1.4 + rm() * 1.2;
    I.add('cilindro6', x, 1.4 * e, z, 0.35 * e, 2.8 * e, 0.35 * e, 0, '#8A5A3B');
    I.add('bola', x, 3.6 * e, z, 3.2 * e, 3.4 * e, 3.2 * e, 0, ['#3E7D3A', '#4C8F45', '#356E33'][k % 3]);
  }

  // araucárias (ao fundo, à esquerda do pátio, como no Street View)
  const araucaria = (x, z, e) => {
    I.add('cilindro6', x, 4.5 * e, z, 0.42 * e, 9 * e, 0.42 * e, 0, '#7A5236');
    [[7.4, 6.4], [8.4, 5.4], [9.3, 3.8]].forEach(([y, d]) => I.add('cilindro', x, y * e, z, d * e, 0.7 * e, d * e, 0, '#2F5E36'));
  };
  [[13, 95, 1], [18.5, 90.5, 1.15], [24, 96.5, 0.9], [30.5, 92, 1.05], [-4, 96, 1.2], [-9, 87, 1.1], [-3, 78, 1.3], [-12, 99, 1], [-7, 68, 1.15], [1, 60, 1]]
    .forEach(([x, z, e]) => { araucaria(x, z, e); marcar(x - 3, z - 3, x + 3, z + 3); });

  // árvores dentro do terreno (longe dos prédios e caminhos)
  const ra = rng(42);
  let n = 0, tent = 0;
  while (n < 55 && tent++ < 5000) {
    const x = 8 + ra() * 150, z = 3 + ra() * 96;
    const i = Math.floor(x / C), j = Math.floor(z / C);
    const k = i + j * W;
    if (!chao[k] || !noLote(k) || ocupado[k] || dist[k] < 12) continue;
    const e = 0.8 + ra() * 0.7, y0 = yCanto(k, x, z);
    I.add('cilindro6', x, y0 + 0.8 * e, z, 0.42 * e, 1.6 * e, 0.42 * e, 0, '#8A5A3B');
    I.add('bola', x, y0 + 2.6 * e, z, 3.2 * e, 3.6 * e, 3.2 * e, 0, ['#4C9F50', '#5DB35E', '#3E8E4A', '#6CBF5A'][n % 4]);
    n++;
  }

  const pisos = [];
  for (const [m, t] of [[grama, T.grama], [concreto, T.concreto], [azulejo, T.azulejo], [asfalto, T.asfalto], [paver, T.paver]]) {
    const ms = m.malha(new THREE.MeshLambertMaterial({ map: t, vertexColors: true }));
    if (ms) { grupo.add(ms); pisos.push(ms); }
  }
  return { pisos };
}

// Letreiro da marquise do ginásio: "Sistema Fiep | SESI SENAI IEL" em branco sobre fundo escuro.
function texturaLetreiro(fundo, proporcao) {
  const L = 1024, A = Math.round(L / proporcao), m = A / 2;
  const cv = document.createElement('canvas'); cv.width = L; cv.height = A;
  const cx = cv.getContext('2d');
  cx.fillStyle = fundo; cx.fillRect(0, 0, L, A);
  cx.textBaseline = 'middle'; cx.textAlign = 'left';
  cx.font = 'italic 900 100px Nunito, system-ui, sans-serif';
  const palavras = ['SESI', 'SENAI', 'IEL'], gap = 46;
  const largTexto = palavras.reduce((t, p) => t + cx.measureText(p).width, 0) + gap * 2;
  let x = (L - (230 + largTexto)) / 2;
  cx.fillStyle = '#E5E7EB'; cx.font = '700 30px Nunito, system-ui, sans-serif';
  cx.fillText('Sistema', x, m - 20); cx.fillText('Fiep', x, m + 18);
  for (let k = 0; k < 4; k++) cx.fillRect(x + 125, m - 26 + k * 15, 50, 8);          // marcas das 4 casas
  cx.fillRect(x + 200, m - 48, 4, 96);                                               // barra vertical
  x += 230;
  cx.font = 'italic 900 100px Nunito, system-ui, sans-serif';
  palavras.forEach((p, k) => {
    cx.fillStyle = '#FFFFFF'; cx.fillText(p, x, m + 4); x += cx.measureText(p).width;
    if (k < 2) { cx.fillStyle = '#9CA3AF'; for (let n = 0; n < 5; n++) cx.fillRect(x + gap / 2 - 2, m - 34 + n * 15, 5, 7); }
    x += gap;
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// Outdoor da frente: faixa clara com o título e duas áreas (ícones laranja), em cinza-lilás.
function texturaOutdoor() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 460;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#6C6886'; cx.fillRect(0, 0, 1024, 460);
  cx.fillStyle = '#E9E8EE'; cx.fillRect(0, 0, 1024, 92);
  cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillStyle = '#4B4A5C'; cx.font = '700 46px Nunito, system-ui, sans-serif';
  cx.fillText('AQUI VOCÊ ENCONTRA SOLUÇÕES EM:', 512, 48);
  cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(511, 130, 2, 290);
  [['EDUCAÇÃO', 256], ['SEGURANÇA E SAÚDE', 768]].forEach(([t, x]) => {
    cx.fillStyle = '#F28C28'; cx.fillRect(x - 55, 140, 110, 110);
    cx.fillStyle = '#FFFFFF'; cx.fillRect(x - 30, 165, 60, 60);
    cx.font = '800 42px Nunito, system-ui, sans-serif'; cx.fillText(t, x, 310);
    cx.font = '600 30px Nunito, system-ui, sans-serif'; cx.fillStyle = '#DCDAE6';
    cx.fillText(t === 'EDUCAÇÃO' ? 'SENAI · cursos e aprendizagem' : 'SESI · saúde do trabalhador', x, 372);
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
