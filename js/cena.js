// Constrói o mundo 3D a partir da grade: pisos, paredes, portas, fachadas,
// telhados, móveis e exterior. Um mundo só: cada folha da planta fica na sua
// altura de verdade, com um grupo "base" (piso, paredes até 2,3 m, móveis,
// rótulos) e um grupo "sup" (paredes acima de 2,3 m, fachada, telhado), que
// somem conforme o jogador anda (vista em corte).
import * as THREE from 'three';
import { W, H, N, CELULA as C, niveis, salas, LISTA_NIVEIS, ARESTA, Y_CAMADA } from './mapa.js';
import { FOLHAS } from '../dados/planta.js';
import { Y_FOLHA, Y_INF } from './relevo.js';
import { criarTexturas, texturaTexto } from './texturas.js';
import { Montador, Instancias } from './montador.js';
import { mobiliar, construirExterior, maiorRet } from './detalhes.js';
import { construirGinasio } from './ginasio.js';
import { construirEscadas } from './escadas.js';

export const ALT = 2.3;      // altura das paredes internas (vista em corte)
const ESP = 0.16;            // espessura das paredes
const AZUL = '#1E4FBF';

// prédios: altura (acima do piso da folha) e acabamento da fachada
const PREDIOS = {
  AB: { alt: 4.6, estilo: 'branco', nome: 'Blocos A e B' },
  C0: { alt: 7.6, estilo: 'metal', nome: 'Ginásio' },
  D0: { alt: 4.6, estilo: 'branco', nome: 'Bloco D' },
  E0: { alt: 6.8, estilo: 'branco', nome: 'Auditório' },
  // pisos de baixo: as paredes sobem até o térreo (4,4 m)
  B1: { alt: 4.4, estilo: 'baixo', nome: 'Oficinas' },
  C1: { alt: 4.4, estilo: 'baixo', nome: 'Quadra' },
  D1: { alt: 4.4, estilo: 'baixo', nome: 'Subsolo do Bloco D' },
};
const COM_JANELA = new Set(['aula', 'lab', 'adm', 'atendimento', 'saude', 'biblioteca', 'comida']);
const PALETA_CARTAZ = ['#2E5BD8', '#FF8A3D', '#7B4BB7', '#2BAE66', '#F2C14E', '#E4572E'];
const HISTERESE = 350;       // ms até um grupo escondido voltar a aparecer

export function rotuloSprite(texto, { cor = '#1d2433', fundo = '#ffffff', faixa = null, tamanho = 0.9, negrito = true } = {}) {
  const esc = 4, fs = 30 * esc, pad = 16 * esc;
  const cv = document.createElement('canvas');
  const cx = cv.getContext('2d');
  cx.font = `${negrito ? 800 : 600} ${fs}px Nunito, system-ui, sans-serif`;
  const tw = cx.measureText(texto).width;
  cv.width = Math.ceil(tw + pad * 2 + (faixa ? 14 * esc : 0));
  cv.height = Math.ceil(fs * 1.6);
  cx.font = `${negrito ? 800 : 600} ${fs}px Nunito, system-ui, sans-serif`;
  const r = cv.height / 2;
  cx.fillStyle = fundo;
  cx.beginPath(); cx.roundRect(0, 0, cv.width, cv.height, r); cx.fill();
  if (faixa) { cx.fillStyle = faixa; cx.beginPath(); cx.arc(pad, cv.height / 2, 7 * esc, 0, Math.PI * 2); cx.fill(); }
  cx.fillStyle = cor; cx.textBaseline = 'middle';
  cx.fillText(texto, pad + (faixa ? 14 * esc : 0), cv.height / 2 + fs * 0.05);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set((tamanho * cv.width) / cv.height, tamanho, 1);
  sp.renderOrder = 10;
  return sp;
}

function clarear(hex, t) {
  const c = new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), t);
  return '#' + c.getHexString();
}

/** Instancias que somam dy na altura (móveis de uma sala no piso de baixo) */
const deslocar = (I, dy) => (dy ? { add: (geo, x, y, z, ...r) => I.add(geo, x, y + dy, z, ...r) } : I);

export function construirCena(scene) {
  const T = criarTexturas();
  const rotulos = [];
  const letreiros = [];
  const pisos = [];          // malhas de piso (para tocar no chão e andar até lá)
  let ginasio = null;
  const matTex = (tex) => new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
  const matCor = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matVidro = new THREE.MeshLambertMaterial({ color: '#BFE3F5', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const matJanela = new THREE.MeshPhongMaterial({ color: '#ffffff', vertexColors: true, shininess: 80, specular: '#8fb3d9' });
  const sala = (v) => (v > 0 ? salas[v - 1] : null);

  // ---------- grupos por folha ----------
  const folhas = {};
  for (const F of Object.keys(FOLHAS)) {
    const base = new THREE.Group(), sup = new THREE.Group();
    base.name = `${F}-base`; sup.name = `${F}-sup`;
    scene.add(base, sup);
    folhas[F] = {
      F, base, sup, y: Y_FOLHA[F], nivel: FOLHAS[F].nivel, bloco: FOLHAS[F].bloco,
      topo: PREDIOS[F]?.alt ?? 4.4,
      m: { piso: new Montador(1.2), madeira: new Montador(3), parede: new Montador(2), liso: new Montador(1), vidro: new Montador(1), janela: new Montador(1) },
      S: { parede: new Montador(2), metal: new Montador(2), liso: new Montador(1), janela: new Montador(1), tel: new Montador(2) },
      I: new Instancias(),
      pedido: { base: -1e9, sup: -1e9 },
    };
  }
  const exterior = new THREE.Group(); exterior.name = 'exterior'; scene.add(exterior);
  const gEscadas = new THREE.Group(); gEscadas.name = 'escadas'; scene.add(gEscadas);
  const gLetreiros = new THREE.Group(); scene.add(gLetreiros);

  /** folha que "é dona" de uma aresta (a sala do lado, de preferência fechada) */
  const folhaDaAresta = (va, vb) => {
    const sa = sala(va), sb = sala(vb);
    if (sa && sb) return (!sa.externo || sb.externo ? sa : sb).folha;
    return (sa || sb)?.folha;
  };

  for (const n of LISTA_NIVEIS) {
    const L = niveis[n], Y0 = Y_CAMADA[n];
    const sv = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? L.sala[i + j * W] : -1);

    // ---------- pisos ----------
    // (sem piso: vão da escada, degraus — desenhados em escadas.js — e o vão do ginásio).
    // No piso de baixo o "vão" é o espaço embaixo do lance de cima, e embaixo dos patamares e
    // degraus altos também há chão: ali o piso continua (antes ficava um buraco para o céu
    // embaixo das escadas do B e do D).
    const chavePiso = (k) => {
      const v = L.sala[k];
      if (v <= 0 || salas[v - 1].tipo === 'vazio') return 0;
      if (n === 0 && (L.vao[k] || L.esc[k] === 1)) return 0;
      if (n === -1 && L.esc[k] === 1 && !(salas[v - 1].y < L.alt[k] - 0.15)) return 0;
      return v;
    };
    for (const p of retangulos(chavePiso)) {
      const s = salas[p.v - 1], K = folhas[s.folha];
      const x1 = p.i * C, x2 = (p.e + 1) * C, z1 = p.j1 * C, z2 = (p.j2 + 1) * C, y = s.y + 0.02;
      if (s.tipo === 'quadra') { K.m.piso.chao(x1, z1, x2, z2, y, '#2BB3D6'); continue; } // o desenho da quadra fica por cima (ginasio.js)
      if (s.tipo === 'auditorio') { K.m.madeira.chao(x1, z1, x2, z2, y, '#C08A5A'); continue; }
      const t = s.tipo === 'circulacao' || s.tipo === 'galeria' || s.tipo === 'escada' ? 0.05 : s.tipo === 'aula' ? 0.9 : 0.45; // sala de aula: piso branco (foto)
      K.m.piso.chao(x1, z1, x2, z2, y, clarear(s.cor, t));
    }
    if (n === 0) {
      // laje embaixo do piso do térreo onde embaixo é pátio (a passarela do Bloco B ao D)
      const L1 = niveis[-1];
      for (const p of retangulos((k) => (L.sala[k] > 0 && !L.vao[k] && salas[L.sala[k] - 1].tipo !== 'vazio' && L1.sala[k] === 0 ? L.sala[k] : 0))) {
        folhas[salas[p.v - 1].folha].m.liso.caixa(p.i * C, -0.35, p.j1 * C, (p.e + 1) * C, 0, (p.j2 + 1) * C, '#C9CED6', { base: true, topo: false });
      }
    } else {
      // laje (telhado plano, não se anda) sobre as salas de baixo que não têm prédio em cima
      const L0 = niveis[0];
      for (const p of retangulos((k) => (L.sala[k] > 0 && L0.sala[k] <= 0 && !salas[L.sala[k] - 1].externo ? L.sala[k] : 0))) {
        folhas[salas[p.v - 1].folha].S.tel.caixa(p.i * C, -0.25, p.j1 * C, (p.e + 1) * C, 0.05, (p.j2 + 1) * C, '#B9C0C8', { base: true });
      }
    }

    // ---------- paredes ----------
    // classifica cada aresta e junta trechos contínuos de mesma classe
    const doC = (v) => { const s = sala(v); return s && (s.folha === 'C0' || s.folha === 'C1'); };
    const classe = (o, i, j) => {
      const t = o === 'v' ? L.eV[i + j * (W + 1)] : L.eH[i + j * W];
      if (t === 0 || t === ARESTA.INVISIVEL) return null;
      const va = o === 'v' ? sv(i - 1, j) : sv(i, j - 1), vb = sv(i, j);
      if (t === ARESTA.GRADE) return doC(va) || doC(vb) ? null : 'grade'; // no ginásio o gradil é do ginasio.js
      // fachada: prédio de um lado, pátio (ou piso externo) do outro. Embaixo, "nada" é terra (muro).
      const fora = (v) => (n === 0 ? v <= 0 : v === 0) || !!sala(v)?.externo;
      if (fora(va) !== fora(vb) && (n === 0 || (va >= 0 && vb >= 0))) {
        const v = fora(va) ? vb : va, s = sala(v);
        if (!s || !PREDIOS[s.folha]) return `i|${folhaDaAresta(va, vb)}`;
        return `e|${s.folha}|${fora(va) ? -1 : 1}|${COM_JANELA.has(s.tipo) ? 1 : 0}`;
      }
      const sa = sala(va), sb = sala(vb), F = folhaDaAresta(va, vb);
      if (sa && sb) {
        const lab = (s) => s.tipo === 'lab' || s.tipo === 'biblioteca';
        const circ = (s) => s.tipo === 'circulacao';
        if ((lab(sa) && circ(sb)) || (lab(sb) && circ(sa))) return `g|${F}`;
      }
      return `i|${F}`;
    };
    const trechos = [];
    for (let i = 0; i <= W; i++) {
      let j = 0;
      while (j < H) {
        const k = classe('v', i, j);
        if (!k) { j++; continue; }
        let e = j; while (e + 1 < H && classe('v', i, e + 1) === k) e++;
        trechos.push({ o: 'v', k, x1: i * C, x2: i * C, z1: j * C, z2: (e + 1) * C, i, j1: j, j2: e }); j = e + 1;
      }
    }
    for (let j = 0; j <= H; j++) {
      let i = 0;
      while (i < W) {
        const k = classe('h', i, j);
        if (!k) { i++; continue; }
        let e = i; while (e + 1 < W && classe('h', e + 1, j) === k) e++;
        trechos.push({ o: 'h', k, x1: i * C, x2: (e + 1) * C, z1: j * C, z2: j * C, j, i1: i, i2: e }); i = e + 1;
      }
    }
    const caixaParede = (m, t, y1, y2, hex, extra = 0) => {
      const e = ESP / 2 + extra;
      if (t.o === 'v') m.caixa(t.x1 - e, Y0 + y1, t.z1 - ESP / 2, t.x1 + e, Y0 + y2, t.z2 + ESP / 2, hex);
      else m.caixa(t.x1 - ESP / 2, Y0 + y1, t.z1 - e, t.x2 + ESP / 2, Y0 + y2, t.z1 + e, hex);
    };
    // paredes do ginásio que o ginasio.js já desenha inteiras (salão, quadra, arquibancadas)
    const doSalao = (v) => { const s = sala(v); return s && s.folha === 'C1' && (s.id === 'c1-circ' || s.tipo === 'quadra' || s.tipo === 'arquibancada' || s.id === 'c1-passarela-s'); };
    for (const t of trechos) {
      const comp = t.o === 'v' ? t.z2 - t.z1 : t.x2 - t.x1;
      const [va, vb] = t.o === 'v' ? [sv(t.i - 1, t.j1), sv(t.i, t.j1)] : [sv(t.i1, t.j - 1), sv(t.i1, t.j)];
      const partes = t.k.split('|');
      const F = partes[0] === 'e' ? partes[1] : partes[1] || folhaDaAresta(va, vb);
      const K = folhas[F] || folhas[folhaDaAresta(va, vb)] || folhas.AB;
      if (t.k === 'grade') {
        caixaParede(K.m.liso, t, 0.95, 1.05, '#E06A3B', -0.03);
        caixaParede(K.m.vidro, t, 0.05, 0.95, '#ffffff', -0.05);
        continue;
      }
      if (partes[0] === 'g') {
        // divisória de vidro com montantes (laboratórios / biblioteca)
        caixaParede(K.m.liso, t, 0, 0.12, '#4B5563');
        caixaParede(K.m.liso, t, 2.12, ALT, '#4B5563');
        caixaParede(K.m.vidro, t, 0.12, 2.12, '#ffffff', -0.05);
        for (let s = 0; s <= comp + 0.01; s += 1.2) {
          const x = t.o === 'v' ? t.x1 : t.x1 + Math.min(s, comp), z = t.o === 'v' ? t.z1 + Math.min(s, comp) : t.z1;
          K.m.liso.caixa(x - 0.04, Y0, z - 0.04, x + 0.04, Y0 + ALT, z + 0.04, '#4B5563');
        }
        caixaParede(K.m.liso, t, ALT, ALT + 0.05, '#3B4A6B', 0.01);
        if (n === -1) caixaParede(K.S.parede, t, ALT, -Y0, '#F7F5F0');
        continue;
      }
      // parede comum (interna ou base da fachada); no ginásio, verde como nas fotos
      const doGinasio = (v) => { const q = sala(v); return q && q.folha === 'C1' && q.tipo !== 'vestiario' && q.tipo !== 'servico'; };
      const dep = (v) => !!sala(v)?.id?.startsWith('c1-dep');   // depósitos embaixo da arquibancada: por dentro, concreto
      const verde = n === -1 && (doGinasio(va) || doGinasio(vb)) && !dep(va) && !dep(vb);
      caixaParede(K.m.parede, t, 0, ALT, verde ? '#2FAE5A' : dep(va) || dep(vb) ? '#ECE8E0' : '#F7F5F0');
      caixaParede(K.m.liso, t, 0, 0.12, '#8C93A0', 0.012);
      caixaParede(K.m.liso, t, ALT, ALT + 0.05, '#3B4A6B', 0.01);
      // piso de baixo: a parede continua até o piso do térreo (parte alta, some quando você entra)
      if (n === -1 && !(doSalao(va) || doSalao(vb))) {
        const fachada = partes[0] === 'e';
        caixaParede(K.S.parede, t, ALT, -Y0 - (fachada ? 0.7 : 0), verde ? '#2FAE5A' : '#FBFAF7');
        if (fachada) caixaParede(K.S.liso, t, -Y0 - 0.7, -Y0, AZUL, 0.05);
      }

      if (partes[0] === 'e') {
        const [, P, ladoS, jan] = partes;
        const lado = Number(ladoS), info = PREDIOS[P], S = folhas[P].S;
        const A = info.alt;
        if (info.estilo === 'metal') {
          caixaParede(S.metal, t, ALT, A, '#C9CED6', 0.02);
          caixaParede(S.liso, t, A, A + 0.12, '#9AA3AD', 0.06);
          // faixa contínua de janelas baixas + faixa translúcida alta (ginásio)
          caixaParede(K.m.janela, t, 1.35, 2.05, '#2B3F5C', 0.03);
          caixaParede(S.janela, t, A - 2.0, A - 1.3, '#DDE9F5', 0.03);
        } else {
          if (info.estilo === 'branco') {
            caixaParede(S.parede, t, ALT, A - 1.1, '#FBFAF7');
            caixaParede(S.liso, t, A - 1.1, A, AZUL, 0.07);
            caixaParede(S.liso, t, A, A + 0.06, '#F3F4F6', 0.08);
          }
          if (jan === '1') {
            // janelas (vidro escuro, caixilho escuro) a cada 1,9 m
            const nJ = Math.floor((comp - 0.5) / 1.9);
            const ini = (comp - nJ * 1.9) / 2;
            for (let q = 0; q < nJ; q++) {
              const a = ini + q * 1.9 + 0.3, b = a + 1.3;
              const e = ESP / 2 + 0.03;
              if (t.o === 'v') K.m.janela.caixa(t.x1 - e, Y0 + 0.95, t.z1 + a, t.x1 + e, Y0 + 2.1, t.z1 + b, '#2B3F5C');
              else K.m.janela.caixa(t.x1 + a, Y0 + 0.95, t.z1 - e, t.x1 + b, Y0 + 2.1, t.z1 + e, '#2B3F5C');
              // peitoril branco do lado de fora
              const off = lado * (ESP / 2 + 0.08);
              if (t.o === 'v') K.m.liso.caixa(t.x1 + off - 0.06, Y0 + 0.88, t.z1 + a - 0.05, t.x1 + off + 0.06, Y0 + 0.95, t.z1 + b + 0.05, '#FFFFFF');
              else K.m.liso.caixa(t.x1 + a - 0.05, Y0 + 0.88, t.z1 + off - 0.06, t.x1 + b + 0.05, Y0 + 0.95, t.z1 + off + 0.06, '#FFFFFF');
            }
          }
        }
      }

      // cartazes e extintores no lado do corredor
      const passo = 0.4;
      for (let s = 1.2; s < comp - 0.8; s += passo) {
        const i = t.o === 'v' ? t.i : Math.floor((t.x1 + s) / C), j = t.o === 'v' ? Math.floor((t.z1 + s) / C) : t.j;
        const h = (i * 73856093) ^ (j * 19349663);
        const sel = Math.abs(h) % 37;
        if (sel !== 0 && sel !== 1) continue;
        const va2 = t.o === 'v' ? sv(i - 1, j) : sv(i, j - 1), vb2 = sv(i, j);
        const sa = sala(va2), sb = sala(vb2);
        const lado = sb && sb.tipo === 'circulacao' && !(sa && sa.tipo === 'circulacao') ? 1 : sa && sa.tipo === 'circulacao' && !(sb && sb.tipo === 'circulacao') ? -1 : 0;
        if (!lado) continue;
        const off = lado * (ESP / 2 + 0.03);
        const x = t.o === 'v' ? t.x1 + off : t.x1 + s, z = t.o === 'v' ? t.z1 + s : t.z1 + off;
        if (sel === 0) {
          const cor = PALETA_CARTAZ[Math.abs(h >> 5) % PALETA_CARTAZ.length];
          K.I.add('caixa', x, Y0 + 1.5, z, t.o === 'v' ? 0.03 : 0.75, 0.95, t.o === 'v' ? 0.75 : 0.03, 0, cor);
          K.I.add('caixa', x + (t.o === 'v' ? lado * 0.01 : 0), Y0 + 1.62, z + (t.o === 'h' ? lado * 0.01 : 0), t.o === 'v' ? 0.03 : 0.45, 0.4, t.o === 'v' ? 0.45 : 0.03, 0, '#FFFFFF');
        } else {
          const ox = t.o === 'v' ? lado * 0.12 : 0, oz = t.o === 'h' ? lado * 0.12 : 0;
          K.I.add('cilindro', x + ox, Y0 + 0.75, z + oz, 0.18, 0.55, 0.18, 0, '#D62828');
          K.I.add('caixa', x, Y0 + 1.55, z, t.o === 'v' ? 0.02 : 0.3, 0.3, t.o === 'v' ? 0.3 : 0.02, 0, '#D62828');
        }
      }
    }

    // ---------- portas: batentes, verga e folhas abertas ----------
    const ab = [...L.aberturas].sort((a, b) => (a.o < b.o ? -1 : a.o > b.o ? 1 : a.o === 'v' ? a.i - b.i || a.j - b.j : a.j - b.j || a.i - b.i));
    const vaos = [];
    for (const a of ab) {
      const u = vaos[vaos.length - 1];
      if (u && u.o === a.o && (a.o === 'v' ? u.i === a.i && u.j2 + 1 === a.j : u.j === a.j && u.i2 + 1 === a.i)) { if (a.o === 'v') u.j2 = a.j; else u.i2 = a.i; }
      else vaos.push(a.o === 'v' ? { o: 'v', i: a.i, j1: a.j, j2: a.j } : { o: 'h', j: a.j, i1: a.i, i2: a.i });
    }
    for (const v of vaos) {
      const vert = v.o === 'v';
      const x1 = vert ? v.i * C : v.i1 * C, x2 = vert ? v.i * C : (v.i2 + 1) * C;
      const z1 = vert ? v.j1 * C : v.j * C, z2 = vert ? (v.j2 + 1) * C : v.j * C;
      const comp = vert ? z2 - z1 : x2 - x1;
      const mi = vert ? Math.floor((v.j1 + v.j2) / 2) : Math.floor((v.i1 + v.i2) / 2);
      const va = vert ? sv(v.i - 1, mi) : sv(mi, v.j - 1), vb = vert ? sv(v.i, mi) : sv(mi, v.j);
      const sa = sala(va), sb = sala(vb);
      const K = folhas[folhaDaAresta(va, vb)] || folhas.AB;
      const tv = { o: v.o, x1, x2, z1, z2 };
      // verga sobre a porta
      caixaParede(K.m.parede, tv, 2.12, ALT, '#F7F5F0');
      caixaParede(K.m.liso, tv, ALT, ALT + 0.05, '#3B4A6B', 0.01);
      if (n === -1) caixaParede(K.S.parede, tv, ALT, -Y0, '#FBFAF7');   // a parede continua até o térreo
      // batentes
      for (const [px, pz] of [[x1, z1], [x2, z2]]) K.m.liso.caixa(px - 0.07, Y0, pz - 0.07, px + 0.07, Y0 + 2.14, pz + 0.07, '#5B6475');
      const externa = n === 0 ? va <= 0 || vb <= 0 : va === 0 || vb === 0;
      const dentro = externa ? (va > 0 ? -1 : 1) : (sb && !sb.aberto ? 1 : sa && !sa.aberto ? -1 : 1);
      // parte alta da fachada sobre portas externas
      if (externa && n === 0) {
        const s = sa || sb; const info = s && PREDIOS[s.folha];
        if (info && info.estilo !== 'baixo') {
          const S = folhas[s.folha].S;
          if (info.estilo === 'metal') caixaParede(S.metal, tv, ALT, info.alt, '#C9CED6', 0.02);
          else { caixaParede(S.parede, tv, ALT, info.alt - 1.1, '#FBFAF7'); caixaParede(S.liso, tv, info.alt - 1.1, info.alt, AZUL, 0.07); }
        }
      }
      // folhas (abertas a ~75°, para dentro da sala)
      if (comp < 0.7 || (sa?.aberto && sb?.aberto && !externa)) continue;
      const duas = comp > 1.9;
      const larg = duas ? comp / 2 - 0.05 : Math.min(1.0, comp - 0.1);
      const ang = 1.3;
      const fls = duas ? [[x1, z1, 1], [x2, z2, -1]] : [[x1, z1, 1]];
      for (const [hx, hz, sent] of fls) {
        let dx, dz;
        if (vert) { dx = dentro * Math.sin(ang); dz = sent * Math.cos(ang); }
        else { dx = sent * Math.cos(ang); dz = dentro * Math.sin(ang); }
        const rot = Math.atan2(dx, dz);
        const cor = externa ? '#2B3F5C' : '#B07A4A';
        K.I.add('caixa', hx + dx * larg / 2, Y0 + 1.04, hz + dz * larg / 2, 0.05, 2.06, larg, rot, cor);
        if (!externa) K.I.add('caixa', hx + dx * larg * 0.85, Y0 + 1.0, hz + dz * larg * 0.85, 0.12, 0.04, 0.04, rot, '#D1D5DB');
      }
    }

    // ---------- móveis ----------
    for (const s of salas) if (s.nivel === n) mobiliar(s, deslocar(folhas[s.folha].I, s.y));

    // ---------- rótulos das salas ----------
    for (const s of salas) {
      if (s.nivel !== n || !s.nome || !(s.listar || s.tipo === 'escada')) continue;
      const r = maiorRet(s);
      const nomeCurto = s.nome.replace(/ \((Bloco [A-E]|subsolo D|Oficinas)\)$/, '');
      const sp = rotuloSprite(nomeCurto, { faixa: s.cor, tamanho: s.tipo === 'escada' ? 0.55 : 0.68 });
      sp.position.set((r.x1 + r.x2) / 2, s.y + ALT + 1.0, (r.z1 + r.z2) / 2);
      sp.userData = { nivel: n, sala: s };
      folhas[s.folha].base.add(sp); rotulos.push(sp);
    }
  }

  // ---------- ginásio (quadra, tabelas, arquibancadas e teto) — ver ginasio.js ----------
  // o ginásio é montado em coordenadas locais (quadra em y 0) e fica 4,4 m abaixo do térreo
  {
    const gG = new THREE.Group(); gG.position.y = Y_INF; gG.name = 'ginasio';
    try { ginasio = construirGinasio(gG, folhas.C1.I); } catch (e) { console.error('ginásio:', e); }
    folhas.C1.base.add(gG);
  }

  // ---------- escadas ----------
  const esc = construirEscadas(gEscadas);
  pisos.push(...esc.pisos);

  // ---------- exterior ----------
  {
    const Ie = new Instancias();
    const ext = construirExterior(exterior, Ie, T);
    Ie.construir(exterior);
    if (ext?.pisos) pisos.push(...ext.pisos);
  }

  // ---------- telhados dos prédios do térreo ----------
  const L0 = niveis[0];
  for (const [P, info] of Object.entries(PREDIOS)) {
    if (info.estilo === 'baixo') continue;
    const ehP = (k) => (L0.sala[k] > 0 && salas[L0.sala[k] - 1].folha === P && !salas[L0.sala[k] - 1].externo ? 1 : 0);
    for (const p of retangulos(ehP)) folhas[P].S.tel.caixa(p.i * C, info.alt - 0.5, p.j1 * C, (p.e + 1) * C, info.alt - 0.3, (p.j2 + 1) * C, info.estilo === 'metal' ? '#AEB6C0' : '#B9C0C8');
  }

  // ---------- monta as malhas de cada folha ----------
  for (const K of Object.values(folhas)) {
    const add = (g, m, mat, op) => { const ms = m.malha(mat, op); if (ms) g.add(ms); return ms; };
    const p1 = add(K.base, K.m.piso, matTex(T.piso)); if (p1) pisos.push(p1);
    const p2 = add(K.base, K.m.madeira, matTex(T.madeira)); if (p2) pisos.push(p2);
    add(K.base, K.m.parede, matTex(T.parede), { sombra: true });
    add(K.base, K.m.liso, matCor, { sombra: true });
    add(K.base, K.m.janela, matJanela);
    const vid = add(K.base, K.m.vidro, matVidro); if (vid) vid.renderOrder = 2;
    K.I.construir(K.base);
    add(K.sup, K.S.parede, matTex(T.parede), { sombra: true });
    add(K.sup, K.S.metal, matTex(T.metal), { sombra: true });
    add(K.sup, K.S.liso, matCor, { sombra: true });
    add(K.sup, K.S.janela, matJanela);
    add(K.sup, K.S.tel, matTex(T.metal), { sombra: true });
  }

  // ---------- letreiros nas fachadas ----------
  const placa = (txt, w, h, x, y, z, rot, fundo = AZUL, cor = '#FFFFFF', P = null) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texturaTexto([txt], { fundo, cor, larg: Math.round(1024 * Math.min(2, w / h / 6)), alt: 150 }) }));
    m.position.set(x, y, z); m.rotation.y = rot;
    (P ? folhas[P].sup : exterior).add(m);
  };
  const c0 = salas.find((s) => s.id === 'c0-circ')?.rets[0];
  if (c0) placa('GINÁSIO DO SESI', 13, 1.7, (c0.x1 + c0.x2) / 2 - 6, 5.6, c0.z2 + 0.12, 0, '#FFFFFF', AZUL, 'C0');
  const audS = salas.find((s) => s.id === 'e0-auditorio');
  if (audS) { const aud = maiorRet(audS); placa('AUDITÓRIO', 8, 1.0, aud.x1 - 0.13, 6.25, (aud.z1 + aud.z2) / 2, -Math.PI / 2, AZUL, '#FFFFFF', 'E0'); }
  const dd = salas.filter((s) => s.folha === 'D0' && s.tipo === 'aula').map(maiorRet);
  if (dd.length) {
    const dz2 = Math.max(...dd.map((r) => r.z2)), dx1 = Math.min(...dd.map((r) => r.x1));
    placa('BLOCO D · SALAS DE AULA', 10, 0.95, dx1 + 6, 4.05, dz2 + 0.13, 0, AZUL, '#FFFFFF', 'D0');
  }

  // ---------- letreiros dos blocos (em cima dos prédios do térreo) ----------
  const porBloco = {};
  for (const s of salas) {
    if (s.nivel !== 0) continue;
    for (const r of s.rets) {
      const b = (porBloco[s.bloco] ||= { x1: 1e9, z1: 1e9, x2: -1e9, z2: -1e9 });
      b.x1 = Math.min(b.x1, r.x1); b.z1 = Math.min(b.z1, r.z1); b.x2 = Math.max(b.x2, r.x2); b.z2 = Math.max(b.z2, r.z2);
    }
  }
  const coresBloco = { A: '#E4572E', B: '#2E86DE', C: '#17A589', D: '#F39C12', E: '#8E44AD' };
  const altBloco = { A: 4.6, B: 4.6, C: 7.6, D: 4.6, E: 6.8 };
  for (const [b, r] of Object.entries(porBloco)) {
    const sp = rotuloSprite(`BLOCO ${b}`, { fundo: coresBloco[b], cor: '#ffffff', tamanho: 1.9 });
    let z = (r.z1 + r.z2) / 2;
    if (b === 'A') z = r.z2 - 4;
    if (b === 'B') z = r.z1 + 4;
    sp.position.set((r.x1 + r.x2) / 2, altBloco[b] + 4, z);
    sp.userData = { letreiro: true, perto: 20 };
    gLetreiros.add(sp); letreiros.push(sp);
  }

  // ---------- vista em corte: o que fica em cima de cada sala de baixo ----------
  const L1 = niveis[-1];
  const acima = new Map();     // idx da sala de baixo -> { folhas:Set, mista }
  {
    const cont = new Map(), total = new Map();
    for (let k = 0; k < N; k++) {
      const v = L1.sala[k]; if (v <= 0) continue;
      total.set(v, (total.get(v) || 0) + 1);
      const u = L0.sala[k];
      if (u > 0 && !L0.vao[k] && salas[u - 1].tipo !== 'vazio' && salas[u - 1].y > salas[v - 1].y + 1) {
        const m = cont.get(v) || new Map(); cont.set(v, m);
        m.set(salas[u - 1].folha, (m.get(salas[u - 1].folha) || 0) + 1);
      }
    }
    for (const [v, tot] of total) {
      const m = cont.get(v) || new Map();
      let cob = 0; const fs = new Set();
      for (const [F, c] of m) { cob += c; if (c * C * C > 1) fs.add(F); }
      acima.set(v, { folhas: fs, mista: tot * C * C > 400 && cob / tot < 0.6 });
    }
  }
  const folhasSobre = (k) => {
    const res = new Set(), i0 = k % W, j0 = (k - i0) / W;
    for (let j = j0 - 3; j <= j0 + 3; j++) for (let i = i0 - 3; i <= i0 + 3; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const u = L0.sala[i + j * W];
      if (u > 0 && !L0.vao[i + j * W] && salas[u - 1].tipo !== 'vazio') res.add(salas[u - 1].folha);
    }
    return res;
  };
  const visivel = (K, parte, agora) => agora - K.pedido[parte] > HISTERESE;

  return {
    folhas,
    ginasio,
    rotulos,
    pisos,
    /** a folha está aparecendo (piso e móveis)? */
    folhaVisivel(F) { return !folhas[F] || folhas[F].base.visible; },
    /**
     * Vista em corte (chamar a cada quadro): esconde a parte alta do prédio em que você
     * está, os andares em cima de você e o que fica entre a câmera e você.
     */
    atualizar(jog, cam) {
      const agora = performance.now();
      const pedir = (F, parte) => { if (folhas[F]) folhas[F].pedido[parte] = agora; };
      const [i, j] = [Math.floor(jog.x / C), Math.floor(jog.z / C)];
      const k = i >= 0 && j >= 0 && i < W && j < H ? i + j * W : -1;
      const v = k >= 0 ? niveis[jog.nivel].sala[k] : -1;
      const s = sala(v);
      // 1) dentro de um prédio: some a parte alta dele (Bloco C: térreo e quadra juntos)
      if (s && !s.externo) {
        pedir(s.folha, 'sup');
        if (s.bloco === 'C' || s.folha === 'C0' || s.folha === 'C1') { pedir('C0', 'sup'); pedir('C1', 'sup'); }
      }
      // 2) numa sala de baixo: some o andar de cima (piso, paredes e móveis)
      if (s && jog.nivel === -1) {
        const a = acima.get(v);
        const fs = a?.mista ? folhasSobre(k) : a?.folhas || [];
        // (a folha em que você está nunca some inteira: a galeria de baixo é do E0, e sem isso
        //  o piso dela sumia junto com o auditório)
        for (const F of fs) { if (F !== s.folha) pedir(F, 'base'); pedir(F, 'sup'); }
      }
      // 3) o que fica entre a câmera e a cabeça do jogador
      const hx = jog.x, hy = jog.y + 1.3, hz = jog.z;
      const dx = cam.x - hx, dy = cam.y - hy, dz = cam.z - hz;
      const d = Math.hypot(dx, dy, dz), passos = Math.min(60, Math.ceil(d / 0.5));
      for (let p = 1; p < passos; p++) {
        const t = p / passos, x = hx + dx * t, y = hy + dy * t, z = hz + dz * t;
        const ii = Math.floor(x / C), jj = Math.floor(z / C);
        if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
        for (const nn of LISTA_NIVEIS) {
          const u = niveis[nn].sala[ii + jj * W];
          if (u <= 0) continue;
          const q = salas[u - 1];
          if (q.tipo === 'vazio' || q.externo) continue;
          const K = folhas[q.folha], y0 = Y_CAMADA[nn];
          if (y < y0 + 0.3 || y > y0 + K.topo) continue;
          if (y >= y0 + ALT) pedir(q.folha, 'sup');
          else if (K.nivel === 0 && jog.y < y0 - 1 && q.folha !== s?.folha) { pedir(q.folha, 'base'); pedir(q.folha, 'sup'); }
        }
      }
      for (const K of Object.values(folhas)) {
        K.base.visible = visivel(K, 'base', agora);
        K.sup.visible = K.base.visible && visivel(K, 'sup', agora);
      }
    },
    atualizarRotulos(px, pz, py = 0) {
      for (const s of letreiros) {
        const d = Math.hypot(s.position.x - px, s.position.z - pz);
        s.material.opacity = Math.min(1, Math.max(0, (d - s.userData.perto) / 8));
        s.visible = s.material.opacity > 0.02;
      }
      for (const s of rotulos) {
        const d = Math.hypot(s.position.x - px, s.position.z - pz) + Math.max(0, Math.abs(s.userData.sala.y - py) - 2) * 3;
        s.visible = d < 34;
        s.material.opacity = Math.min(1, Math.max(0, (34 - d) / 8));
      }
    },
  };
}

/** junta células com a mesma chave (≠ 0) em retângulos: [{i, e, j1, j2, v}] */
function retangulos(chave) {
  let abertos = new Map();
  const res = [];
  for (let j = 0; j <= H; j++) {
    const runs = [];
    if (j < H) {
      let i = 0;
      while (i < W) {
        const v = chave(i + j * W);
        if (!v) { i++; continue; }
        let e = i; while (e + 1 < W && chave(e + 1 + j * W) === v) e++;
        runs.push({ i, e, v }); i = e + 1;
      }
    }
    const novos = new Map();
    for (const r of runs) {
      const ch = `${r.i},${r.e},${r.v}`;
      const ant = abertos.get(ch);
      if (ant) { ant.j2 = j; novos.set(ch, ant); abertos.delete(ch); } else novos.set(ch, { ...r, j1: j, j2: j });
    }
    for (const p of abertos.values()) res.push(p);
    abertos = novos;
  }
  return res;
}
