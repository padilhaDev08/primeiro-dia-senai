// Ginásio do SESI (Bloco C): casa do Pato Basquete.
// Refeito a partir das fotos reais (pasta fotossenai; a principal é a foto
// do canto com o ginásio vazio e a passarela branca na frente).
//
// O ginásio é um salão só, aberto da quadra até o telhado (não tem mais a
// laje do térreo em volta). Tudo aqui é montado em coordenadas LOCAIS: a
// quadra fica em y = 0 e o térreo em y = 4,4. O cena.js põe este grupo em
// y = -4,4 no mundo.
//
//  - NORTE: arquibancada grande verde com 6 fileiras, muro verde e gradil
//    branco na frente, 3 escadinhas azuis e as pontas inclinadas. Em cima
//    dela, a passarela do térreo (o 7º degrau). Os depósitos ficam embaixo
//    das fileiras de cima, com porta para o corredor de trás.
//  - SUL: passarela cinza 0,6 m acima da quadra, atrás de um gradil comprido
//    com 2 passagens, rampa no oeste e 2 degraus de banco. Em cima, a sacada
//    do saguão de entrada.
//  - LESTE: painel azul-marinho "CALDEIRÃO" com o logo do time, portas dos
//    vestiários e, no térreo, a sacada do corredor.
//  - OESTE: painel azul e a faixa "Sistema Fiep | SESI".
//  - Tabelas móveis com base laranja e pórtico prateado com relógio de 24 s.
//  - Teto em treliça espacial escura com refletores redondos e redes.
// As escadas grandes (E1, E2, E3), a rampa e os degraus da passarela vêm de
// ESCADAS em dados/planta.js e são desenhados pelo escadas.js.
// Placas: só nomes da escola e do time (sem patrocinadores, sem mascote).
import * as THREE from 'three';
import { salaPorId, paraMundo, CELULA } from './mapa.js';
import { PORTAS } from '../dados/planta.js';
import { Instancias } from './montador.js';

const ALT = 2.3;            // altura das paredes em corte (igual a cena.js)
const PROF = 4.4;           // do piso da quadra ao piso do térreo
const Y_MUNDO = -PROF;      // onde o grupo do ginásio fica no mundo
const TRUSS_BAIXO = 9.4, TRUSS_TOPO = 11.0, CHAPA = 11.4;
const Y_VERDE = 7.0;        // parede verde até aqui, escura acima
const ESP = 0.16;           // espessura das paredes (igual a cena.js)

// arquibancada norte (fotos: 6 fileiras)
const N_FIL = 6, Y0_FIL = 1.4, ESPELHO = 0.5, PISADA = 0.9;
const Z_PASSARELA = 46.85;  // beira da passarela do térreo, em cima da arquibancada
// faixas de altura das paredes do salão (a de baixo aparece sempre)
const FAIXAS = [[0, ALT], [ALT, PROF], [PROF, 6.7], [6.7, CHAPA]];

const VERDE = '#1F9E4A', VERDE2 = '#25AE55';
const TURQUESA = '#2BB3D6';
const AZUL_FAIXA = '#1C74C9';
const AZUL_SESI = '#1E4FBF';
const AZUL_ESCADA = '#2E5BA8';
const MARINHO = '#1B2A4A';
const MARINHO_MURAL = '#1B3A8A';
const TRELICA = '#2B2F36', ESCURO = '#2A2F38';
const BRANCO = '#F5F6F7';
const CONCRETO = '#B8BEC6';
const LARANJA = '#F07F1E';
const VERMELHO = '#C8102E';
const PRATA = '#C9CDD2';
const AMARELO = '#E8C52A';
const FONTE = 'Nunito, system-ui, sans-serif';

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function canvasTex(cv, extra = {}) {
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  Object.assign(t, extra); return t;
}

// ---------------------------------------------------------------------
// texturas
// ---------------------------------------------------------------------
const PLACAS = [
  { t: 'SESI', fundo: '#FFFFFF', cor: AZUL_SESI },
  { t: 'PATO BASQUETE', fundo: '#FFFFFF', cor: VERMELHO },
  { t: 'SENAI', fundo: AZUL_SESI, cor: '#FFFFFF' },
  { t: 'Sistema Fiep', fundo: '#5B2C83', cor: '#FFFFFF' },
  { t: 'PATO BRANCO · PR', fundo: '#FFFFFF', cor: VERDE },
  { t: 'IEL', fundo: '#FFFFFF', cor: AZUL_SESI },
  { t: 'SESI ESPORTE', fundo: '#FFFFFF', cor: AZUL_SESI },
  { t: 'GINÁSIO DO SESI', fundo: '#F3F4F6', cor: MARINHO },
  { t: 'SESI · SENAI', fundo: LARANJA, cor: '#FFFFFF' },
];
const cacheMat = new Map();
/** material de placa com o texto sempre cabendo */
function matPlaca(p) {
  const k = `${p.t}|${p.fundo}|${p.cor}`;
  if (!cacheMat.has(k)) {
    const larg = 768, alt = 232;
    const cv = document.createElement('canvas'); cv.width = larg; cv.height = alt;
    const c = cv.getContext('2d');
    c.fillStyle = p.fundo; c.fillRect(0, 0, larg, alt);
    c.fillStyle = p.cor; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 100px ${FONTE}`;
    const tam = Math.min(alt * 0.6, 100 * (larg * 0.86) / c.measureText(p.t).width);
    c.font = `900 ${tam}px ${FONTE}`;
    c.fillText(p.t, larg / 2, alt / 2 + tam * 0.04);
    cacheMat.set(k, new THREE.MeshLambertMaterial({ map: canvasTex(cv) }));
  }
  return cacheMat.get(k);
}

/** texto que sempre cabe na largura (em px) */
function textoCabendo(c, txt, x, y, tam, larg, peso = 900) {
  c.font = `${peso} ${tam}px ${FONTE}`;
  const w = c.measureText(txt).width;
  if (w > larg) c.font = `${peso} ${tam * larg / w}px ${FONTE}`;
  c.fillText(txt, x, y);
}

/**
 * Piso pintado. O canvas cobre w x d metros a partir do canto noroeste;
 * (qx, qz) é o centro da quadra 28 x 15 dentro dele.
 */
function texturaQuadra(w, d, qx, qz) {
  const PX = 56;
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * PX); cv.height = Math.round(d * PX);
  const c = cv.getContext('2d');
  const X = (m) => m * PX;
  const L = 28, B = 15;
  const x0 = qx - L / 2, x1 = qx + L / 2, z0 = qz - B / 2, z1 = qz + B / 2;
  c.textAlign = 'center'; c.textBaseline = 'middle';

  // faixa turquesa em volta (até a arquibancada e a passarela)
  c.fillStyle = TURQUESA; c.fillRect(0, 0, cv.width, cv.height);
  // madeira clara (maple) em réguas compridas, dentro das linhas
  const r = rng(77);
  const regua = 0.09;
  for (let z = z0; z < z1; z += regua) {
    let x = x0 - r() * 2;
    while (x < x1) {
      const comp = 1.6 + r() * 2.2;
      c.fillStyle = `hsl(34, ${50 + r() * 10}%, ${77 + r() * 8}%)`;
      const a = Math.max(x, x0), b = Math.min(x + comp, x1);
      c.fillRect(X(a), X(z), X(b - a), X(regua) + 1);
      c.fillStyle = 'rgba(120,80,40,0.16)'; c.fillRect(X(b) - 1, X(z), 1, X(regua));
      x += comp;
    }
  }
  // garrafão turquesa: a área inteira dentro da linha de 3 pontos (como nas fotos)
  const RR = 6.75, LADO = 6.6, ANG = Math.asin(LADO / RR);
  const caminho3 = (bx, s) => {
    const ax = bx + s * 1.575, xr = ax + s * Math.cos(ANG) * RR;
    c.beginPath();
    c.moveTo(X(bx), X(qz - LADO)); c.lineTo(X(xr), X(qz - LADO));
    if (s > 0) c.arc(X(ax), X(qz), X(RR), -ANG, ANG); else c.arc(X(ax), X(qz), X(RR), Math.PI + ANG, Math.PI - ANG, true);
    c.lineTo(X(bx), X(qz + LADO));
  };
  c.fillStyle = TURQUESA;
  for (const [bx, s] of [[x0, 1], [x1, -1]]) { caminho3(bx, s); c.closePath(); c.fill(); }
  // disco azul do lance livre com "SESI"
  for (const fx of [x0 + 5.8, x1 - 5.8]) {
    c.fillStyle = '#1E5FB8'; c.beginPath(); c.arc(X(fx), X(qz), X(1.8), 0, Math.PI * 2); c.fill();
    c.save(); c.translate(X(fx), X(qz)); c.rotate(fx < qx ? Math.PI / 2 : -Math.PI / 2);
    c.fillStyle = '#FFFFFF'; c.font = `900 ${X(0.8)}px ${FONTE}`; c.fillText('SESI', 0, 0); c.restore();
  }

  const linha = (cor, lw) => { c.strokeStyle = cor; c.lineWidth = lw; };
  // vôlei: linhas amarelas finas
  linha(AMARELO, 3);
  c.strokeRect(X(qx - 9), X(qz - 4.5), X(18), X(9));
  c.beginPath(); c.moveTo(X(qx - 3), X(qz - 4.5)); c.lineTo(X(qx - 3), X(qz + 4.5)); c.moveTo(X(qx + 3), X(qz - 4.5)); c.lineTo(X(qx + 3), X(qz + 4.5)); c.stroke();
  // basquete: linhas brancas
  linha('#FFFFFF', 5);
  c.strokeRect(X(x0), X(z0), X(L), X(B));
  c.beginPath(); c.moveTo(X(qx), X(z0)); c.lineTo(X(qx), X(z1)); c.stroke();
  for (const [bx, s] of [[x0, 1], [x1, -1]]) {
    c.strokeRect(Math.min(X(bx), X(bx + s * 5.8)), X(qz - 2.45), X(5.8), X(4.9));
    c.beginPath(); c.arc(X(bx + s * 5.8), X(qz), X(1.8), 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(X(bx + s * 1.575), X(qz), X(1.25), s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5); c.stroke();
  }
  // linha de 3 pontos e círculo central: azul-marinho
  linha(MARINHO, 6);
  for (const [bx, s] of [[x0, 1], [x1, -1]]) { caminho3(bx, s); c.stroke(); }
  c.beginPath(); c.arc(X(qx), X(qz), X(1.8), 0, Math.PI * 2); c.stroke();
  // logo do time no centro
  c.fillStyle = '#FFFFFF';
  c.beginPath(); c.ellipse(X(qx), X(qz), X(1.7), X(0.85), 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = VERMELHO; c.font = `900 ${X(0.62)}px ${FONTE}`; c.fillText('PATO', X(qx), X(qz - 0.15));
  c.fillStyle = AZUL_SESI; c.font = `900 ${X(0.27)}px ${FONTE}`; c.fillText('BASQUETE', X(qx), X(qz + 0.4));

  // escritas brancas na faixa
  c.fillStyle = '#FFFFFF';
  const fN = z0 / 2, fS = (z1 + d) / 2;
  c.font = `900 ${X(0.6)}px ${FONTE}`;
  for (const xx of [qx - 8, qx + 8]) c.fillText('PATO BRANCO', X(xx), X(fN));
  // "BASQUETE" grande no meio da faixa sul (lida de quem está na passarela)
  c.save(); c.translate(X(qx), X(fS)); c.rotate(Math.PI);
  textoCabendo(c, 'BASQUETE', 0, X(0.05), X(1.3), X(11)); c.restore();
  c.font = `900 ${X(0.45)}px ${FONTE}`;
  for (const xx of [qx - 10.8, qx + 10.8]) c.fillText('Sistema Fiep', X(xx), X(fS));
  // pontas: "PATO BASQUETE" no oeste e "SESI" no leste
  const fO = x0 / 2, fL = (x1 + w) / 2;
  c.save(); c.translate(X(fO), X(qz)); c.rotate(-Math.PI / 2);
  textoCabendo(c, 'PATO BASQUETE', 0, 0, X(1.1), X(11)); c.restore();
  c.save(); c.translate(X(fL), X(qz)); c.rotate(Math.PI / 2);
  textoCabendo(c, 'SESI', 0, 0, X(1.6), X(11)); c.restore();
  return canvasTex(cv);
}

let _gradil = null;
/** gradil branco de barras verticais (fundo transparente, alphaTest), um material só */
function matGradil() {
  if (!_gradil) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = '#F7F8F9';
    for (let x = 4; x < 256; x += 16) c.fillRect(x, 0, 4, 64);
    c.fillRect(0, 0, 256, 5); c.fillRect(0, 30, 256, 3); c.fillRect(0, 59, 256, 5);
    _gradil = new THREE.MeshLambertMaterial({ map: canvasTex(cv, { wrapS: THREE.RepeatWrapping }), alphaTest: 0.5, side: THREE.DoubleSide });
  }
  return _gradil;
}

function texturaRede() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.strokeStyle = 'rgba(245,245,240,1)'; c.lineWidth = 1.6;
  for (let x = -128; x < 640; x += 10) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 128, 128); c.stroke();
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 128, 128); c.stroke();
  }
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.moveTo(0, 128);
  for (let x = 0; x <= 512; x += 128) c.quadraticCurveTo(x + 64, 30, x + 128, 128);
  c.lineTo(512, 128); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = '#F5F5F0'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, 2); c.lineTo(512, 2); c.stroke();
  return canvasTex(cv, { wrapS: THREE.RepeatWrapping });
}

function texturaPlacar() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 224;
  const c = cv.getContext('2d');
  c.fillStyle = '#111317'; c.fillRect(0, 0, 512, 224);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#FFFFFF'; c.font = `800 34px ${FONTE}`;
  c.fillText('PATO', 110, 42); c.fillText('VISITANTE', 402, 42);
  c.fillStyle = '#FF3B30'; c.font = '900 92px monospace';
  c.fillText('00', 110, 132); c.fillText('00', 402, 132);
  c.fillStyle = '#FFD60A'; c.font = '900 64px monospace'; c.fillText('10:00', 256, 92);
  c.fillStyle = '#9CA3AF'; c.font = `800 26px ${FONTE}`; c.fillText('1º QUARTO', 256, 168);
  return canvasTex(cv);
}

function texturaRelogio() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#0B0C0E'; c.fillRect(0, 0, 128, 64);
  c.fillStyle = '#FF2D20'; c.font = '900 52px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('24', 64, 34);
  return canvasTex(cv);
}

/** painel do leste (14,5 x 3,8 m): azul-marinho, "CALDEIRÃO" em azul claro e o logo do time */
function texturaMural() {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 536;
  const c = cv.getContext('2d');
  c.fillStyle = MARINHO_MURAL; c.fillRect(0, 0, 2048, 536);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // "CALDEIRÃO" grande, na parte de cima (embaixo ficam as portas dos vestiários)
  c.fillStyle = '#5DA9E9';
  textoCabendo(c, 'CALDEIRÃO', 820, 300, 230, 1350, 'italic 900');
  // painel branco com o nome do time (à direita, como na foto)
  c.fillStyle = '#FFFFFF'; c.fillRect(1640, 150, 330, 250);
  c.fillStyle = VERMELHO; c.font = `900 110px ${FONTE}`; c.fillText('PATO', 1805, 245);
  c.fillStyle = AZUL_SESI; c.font = `900 48px ${FONTE}`; c.fillText('BASQUETE', 1805, 345);
  return canvasTex(cv);
}

function texturaFaixaFiep() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 112;
  const c = cv.getContext('2d');
  c.fillStyle = AZUL_FAIXA; c.fillRect(0, 0, 1024, 112);
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `800 64px ${FONTE}`; c.fillText('Sistema Fiep  |  SESI', 512, 58);
  return canvasTex(cv, { wrapS: THREE.RepeatWrapping });
}

// ---------------------------------------------------------------------
// ajudantes de geometria
// ---------------------------------------------------------------------
const GEO_BARRA = new THREE.BoxGeometry(1, 1, 1);
const matCor = new Map();
function matLiso(cor) {
  if (!matCor.has(cor)) matCor.set(cor, new THREE.MeshLambertMaterial({ color: cor }));
  return matCor.get(cor);
}
/** barras em qualquer direção (treliça, braços, corrimãos) */
function barras(lista, esp, cor) {
  const im = new THREE.InstancedMesh(GEO_BARRA, matLiso(cor), lista.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  lista.forEach(([a, b], i) => {
    dir.subVectors(b, a); const len = dir.length(); dir.normalize();
    q.setFromUnitVectors(up, dir); p.addVectors(a, b).multiplyScalar(0.5); s.set(esp, len, esp);
    im.setMatrixAt(i, m4.compose(p, q, s));
  });
  im.computeBoundingSphere();
  return im;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * Plano vertical com parte de uma textura: v1..v2 escolhe a faixa (0 = base,
 * 1 = topo) e u1..u2 o trecho na horizontal (pode passar de 1 para repetir).
 * rot: 0 olha para +z, PI/2 para +x, -PI/2 para -x, PI para -z.
 */
function painel(grp, mat, x, z, w, y1, y2, rot, v1 = 0, v2 = 1, u1 = 0, u2 = 1) {
  const geo = new THREE.PlaneGeometry(w, y2 - y1);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u1 + uv.getX(i) * (u2 - u1), v1 + uv.getY(i) * (v2 - v1));
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, (y1 + y2) / 2, z); m.rotation.y = rot;
  m.castShadow = false;
  grp.add(m);
  return m;
}

// cadeira preta virada para +z (sg = 1) ou -z (sg = -1)
function cadeira(I, x, z, sg = 1, cor = '#1F2328') {
  I.add('caixa', x, 0.45, z, 0.45, 0.08, 0.45, 0, cor);
  I.add('caixa', x, 0.7, z - sg * 0.2, 0.45, 0.45, 0.06, 0, cor);
  for (const dx of [-0.18, 0.18]) I.add('caixa', x + dx, 0.22, z, 0.04, 0.44, 0.04, 0, '#6B7280');
}

const CAMISAS = ['#C8102E', '#FFFFFF', AZUL_SESI, '#111827', '#F2C14E', '#2BAE66', '#E5E7EB', '#7C3AED', '#C8102E', '#FFFFFF', '#1E5FB8'];
const PELES = ['#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC'];
function torcedor(I, r, x, y, z, sg) {
  I.add('caixa', x, y + 0.36, z, 0.4, 0.52, 0.26, 0, CAMISAS[Math.floor(r() * CAMISAS.length)]);
  I.add('esfera', x, y + 0.78, z, 0.24, 0.27, 0.24, 0, PELES[Math.floor(r() * PELES.length)]);
  I.add('caixa', x, y + 0.08, z + sg * 0.28, 0.36, 0.16, 0.34, 0, '#2E3A59');
}

// ---------------------------------------------------------------------
// o ginásio
// ---------------------------------------------------------------------
/**
 * Monta o ginásio no grupo g (coordenadas locais: quadra em y 0, térreo em 4,4).
 * O parâmetro I fica só por compatibilidade: as instâncias daqui são montadas
 * dentro de g, para andarem junto com o grupo.
 * Devolve { atualizar(camPos, jogador) }, com câmera e jogador no MUNDO.
 */
// eslint-disable-next-line no-unused-vars
export function construirGinasio(g, I_cena) {
  const q = salaPorId.get('c1-quadra'), hall = salaPorId.get('c1-circ');
  const arqN = salaPorId.get('c1-arq-n'), pas = salaPorId.get('c1-passarela-s');
  if (!q || !hall || !arqN || !pas) return null;
  const R = q.rets[0], H = hall.rets[0], A = arqN.rets[0], P = pas.rets[0];
  const cx = (R.x1 + R.x2) / 2, cz = (R.z1 + R.z2) / 2;
  const deps = [...salaPorId.values()].filter((s) => s.id.startsWith('c1-dep'));
  const ZDEP = deps.length ? Math.max(...deps.map((s) => s.rets[0].z2)) : A.z1;   // fundo dos depósitos (49,55)
  const xb0 = cx - 14, xb1 = cx + 14;            // linhas de fundo
  const r = rng(1234);
  // linhas das paredes como o cena.js desenha (presas na grade)
  const grade = (v) => Math.round(v / CELULA) * CELULA;
  const WX1 = grade(H.x1), WX2 = grade(H.x2), WZ1 = grade(H.z1), WZ2 = grade(H.z2);

  // ---------- grupos ----------
  const teto = new THREE.Group(); teto.visible = false;     // treliça, chapa, refletores, redes
  const arqAlto = new THREE.Group();                       // fileiras 3-5, passarela de cima e o gradil dela
  const lados = {};                                        // paredes do salão por lado, em faixas de altura
  for (const k of ['n', 's', 'l', 'o']) {
    lados[k] = FAIXAS.map(() => new THREE.Group());
    for (const f of lados[k]) g.add(f);
  }
  g.add(teto, arqAlto);
  // instâncias por grupo (cada grupo monta as suas no fim)
  const insts = new Map();
  const inst = (grp) => { if (!insts.has(grp)) insts.set(grp, new Instancias()); return insts.get(grp); };
  const I = inst(g), Ia = inst(arqAlto), It = inst(teto);

  /** gradil branco entre (xa,za) e (xb,zb), de y1 a y2, com corrimão em cima */
  const gradil = (grp, xa, za, xb, zb, y1, y2) => {
    const comp = Math.hypot(xb - xa, zb - za);
    if (comp < 0.05) return;
    const geo = new THREE.PlaneGeometry(comp, y2 - y1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * comp / 2);
    const m = new THREE.Mesh(geo, matGradil());
    m.position.set((xa + xb) / 2, (y1 + y2) / 2, (za + zb) / 2); m.rotation.y = -Math.atan2(zb - za, xb - xa);
    grp.add(m);
    inst(grp).add('caixa', (xa + xb) / 2, y2 + 0.03, (za + zb) / 2, xa === xb ? 0.06 : comp, 0.06, xa === xb ? comp : 0.06, 0, BRANCO);
  };
  /** gradil com aberturas: cortes = [[a, b], ...] no eixo do gradil */
  const gradilComVaos = (grp, eixo, fixo, a, b, cortes, y1, y2) => {
    let ini = a;
    for (const [c1, c2] of [...cortes].sort((p, q2) => p[0] - q2[0])) {
      if (c1 > ini) eixo === 'x' ? gradil(grp, ini, fixo, Math.min(c1, b), fixo, y1, y2) : gradil(grp, fixo, ini, fixo, Math.min(c1, b), y1, y2);
      ini = Math.max(ini, c2);
    }
    if (b > ini) eixo === 'x' ? gradil(grp, ini, fixo, b, fixo, y1, y2) : gradil(grp, fixo, ini, fixo, b, y1, y2);
  };

  // ---------- piso pintado (da frente da arquibancada norte até a passarela sul) ----------
  {
    const x0 = A.x1, x1 = A.x2, z0 = A.z2, z1 = P.z1, w = x1 - x0, d = z1 - z0;
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: texturaQuadra(w, d, cx - x0, cz - z0) }));
    piso.rotation.x = -Math.PI / 2; piso.position.set((x0 + x1) / 2, 0.035, (z0 + z1) / 2); piso.receiveShadow = true;
    g.add(piso);
  }

  // ---------- tabelas móveis + pórtico prateado com relógio de 24 s ----------
  {
    const matVidro = new THREE.MeshLambertMaterial({ color: '#DDEFFA', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
    const matRede = new THREE.MeshBasicMaterial({ color: '#FFFFFF', wireframe: true, transparent: true, opacity: 0.85 });
    const matRel = new THREE.MeshBasicMaterial({ map: texturaRelogio() });
    const geoRede = new THREE.CylinderGeometry(0.23, 0.15, 0.42, 12, 2, true);
    const bracos = [];
    for (const [s, xb] of [[1, xb0], [-1, xb1]]) {
      const xBase = xb - s * 1.2;
      I.add('caixa', xBase, 0.575, cz, 2.0, 1.15, 1.2, 0, LARANJA);
      I.add('caixa', xBase, 1.17, cz, 2.02, 0.05, 1.22, 0, BRANCO);
      I.add('caixa', xBase + s * 1.005, 0.55, cz, 0.02, 0.6, 1.0, 0, BRANCO);
      I.add('caixa', xb - s * 1.9, 1.6 + 0.6, cz, 0.3, 3.2 - 1.2, 0.3, 0, '#2B2F36');
      I.add('caixa', xb - s * 1.9, 1.95, cz, 0.45, 1.6, 0.45, 0, LARANJA);
      bracos.push([V3(xb - s * 1.9, 3.3, cz), V3(xb + s * 1.15, 3.4, cz)], [V3(xb - s * 1.6, 1.2, cz), V3(xb + s * 0.6, 3.3, cz)]);
      const xt = xb + s * 1.2;
      const vidro = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.05), matVidro);
      vidro.rotation.y = Math.PI / 2; vidro.position.set(xt, 3.43, cz); vidro.renderOrder = 2; g.add(vidro);
      for (const y of [2.925, 3.93]) I.add('caixa', xt, y, cz, 0.04, 0.05, 1.8, 0, BRANCO);
      for (const zz of [cz - 0.9, cz + 0.9]) I.add('caixa', xt, 3.43, zz, 0.04, 1.05, 0.05, 0, BRANCO);
      for (const y of [3.0, 3.45]) I.add('caixa', xt + s * 0.01, y, cz, 0.03, 0.04, 0.59, 0, '#111827');
      for (const zz of [cz - 0.295, cz + 0.295]) I.add('caixa', xt + s * 0.01, 3.225, zz, 0.03, 0.49, 0.04, 0, '#111827');
      I.add('caixa', xt, 2.86, cz, 0.08, 0.1, 1.8, 0, LARANJA);
      I.add('aro', xb + s * 1.575, 3.05, cz, 0.46, 1, 0.46, 0, '#FF6A13');
      const rede = new THREE.Mesh(geoRede, matRede);
      rede.position.set(xb + s * 1.575, 2.83, cz); g.add(rede);
      // pórtico (treliça prateada) atrás da tabela, com o relógio de 24 s
      const xp = xb - s * 0.8;
      for (const zz of [cz - 2.1, cz + 2.1]) I.add('caixa', xp, 2.45, zz, 0.3, 4.9, 0.3, 0, PRATA);
      I.add('caixa', xp, 4.9, cz, 0.3, 0.3, 4.5, 0, PRATA);
      I.add('caixa', xp, 4.5, cz, 0.25, 0.5, 0.9, 0, '#0B0C0E');
      const rel = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), matRel);
      rel.position.set(xp + s * 0.13, 4.5, cz); rel.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(rel);
    }
    g.add(barras(bracos.filter((_, i) => i % 2 === 0), 0.18, '#2B2F36'), barras(bracos.filter((_, i) => i % 2 === 1), 0.1, '#2B2F36'));
  }

  // ---------- beira da quadra: mesa do placar, bancos e placas ----------
  {
    const zM = A.z2 + 0.95;
    I.add('caixa', cx, 0.73, zM, 5.0, 0.06, 0.8, 0, '#1F2328');
    I.add('caixa', cx, 0.36, zM + 0.38, 5.0, 0.7, 0.04, 0, BRANCO);
    painel(g, matPlaca(PLACAS[1]), cx, zM + 0.405, 4.6, 0.12, 0.62, 0);
    for (let k = -2; k <= 2; k++) cadeira(I, cx + k * 0.9, zM - 0.55, 1);
    for (const sg of [-1, 1]) {
      for (let k = 0; k < 10; k++) cadeira(I, cx + sg * (4.3 + k * 0.6), A.z2 + 0.45, 1);
      const xm = cx + sg * 10.6;
      I.add('caixa', xm, 0.375, A.z2 + 0.45, 0.8, 0.75, 0.6, 0, BRANCO);
      I.add('cilindro', xm, 0.95, A.z2 + 0.45, 0.32, 0.42, 0.32, 0, LARANJA);
    }
    let iP = 0;
    const placa = (x, z, rot) => { painel(g, matPlaca(PLACAS[iP++ % PLACAS.length]), x, z, 2.8, 0.08, 0.93, rot); };
    for (let x = A.x1 + 1.6; x < A.x2 - 1.4; x += 2.86) if (Math.abs(x - cx) > 12) placa(x, A.z2 + 0.1, 0);
    // na frente da passarela sul (sem tampar as 2 passagens)
    const passagens = [[39.9, 41.1], [55.9, 57.1]];
    for (let x = R.x1 + 1.6; x < R.x2 - 1.4; x += 2.86) {
      if (passagens.some(([a, b]) => x + 1.45 > a && x - 1.45 < b)) continue;
      placa(x, P.z1 - 0.95, Math.PI);
    }
    for (const [xx, rot] of [[R.x1 + 0.45, Math.PI / 2], [R.x2 - 0.45, -Math.PI / 2]]) {
      for (const zz of [cz - 5.9, cz - 3.0, cz + 3.0, cz + 5.9]) placa(xx, zz, rot);
    }
  }

  // ---------- arquibancada grande (norte): 6 fileiras + a passarela do térreo ----------
  const zF0 = A.z2 - 0.15;                                   // frente da 1ª fileira (atrás do muro)
  const yK = (k) => Y0_FIL + ESPELHO * k;                    // piso da fileira k
  const zFk = (k) => zF0 - PISADA * k;                       // frente da fileira k
  const corredores = [cx - 12, cx, cx + 12];
  const noCorredor = (x) => corredores.some((c) => Math.abs(x - c) < 0.75);
  {
    const xa = A.x1, xb = A.x2, mx = (xa + xb) / 2, lg = xb - xa;
    // muro verde da frente com o gradil branco em cima
    I.add('caixa', mx, Y0_FIL / 2, A.z2 - 0.075, lg, Y0_FIL, 0.15, 0, VERDE);
    I.add('caixa', mx, Y0_FIL + 0.025, A.z2 - 0.075, lg, 0.05, 0.17, 0, BRANCO);
    gradil(g, xa, A.z2 - 0.08, xb, A.z2 - 0.08, Y0_FIL + 0.05, ALT);
    for (let k = 0; k < N_FIL; k++) {
      const zf = zFk(k), zb = zf - PISADA, y = yK(k), cor = k % 2 ? VERDE : VERDE2;
      const frente = zb >= ZDEP - 0.01;                      // fileiras 0-2: maciças, na frente dos depósitos
      if (frente) {
        I.add('caixa', mx, y / 2, (ZDEP + zf) / 2, lg, y, zf - ZDEP, 0, cor);
      } else {
        // em cima dos depósitos: laje do degrau + espelho na frente
        Ia.add('caixa', mx, y - 0.1, (zb + zf) / 2, lg, 0.2, zf - zb, 0, cor);
        Ia.add('caixa', mx, (yK(k - 1) + y) / 2 - 0.1, zf - 0.03, lg, ESPELHO + 0.2, 0.06, 0, cor);
      }
      const Ii = frente ? I : Ia;
      // faixa amarela na quina do degrau
      Ii.add('caixa', mx, y + 0.006, zf - 0.04, lg, 0.012, 0.08, 0, AMARELO);
      // escadinhas azuis: dois meios-degraus de 0,25 por fileira
      for (const c of corredores) {
        Ii.add('caixa', c, y + 0.01, zf - PISADA / 4, 1.1, 0.04, PISADA / 2, 0, AZUL_ESCADA);
        Ii.add('caixa', c, y + 0.125, zb + PISADA / 4, 1.1, 0.25, PISADA / 2, 0, AZUL_ESCADA);
      }
      // torcida
      for (let x = xa + 0.5; x < xb - 0.4; x += 0.55) {
        if (noCorredor(x)) continue;
        if (r() < 0.3 + 0.35 * Math.abs(x - cx) / 18) continue;
        torcedor(Ii, r, x, y, zf - PISADA / 2 - 0.06, 1);
      }
    }
    // embaixo das fileiras de cima: a parede de trás dos depósitos sobe até a passarela
    Ia.add('caixa', (deps.length ? Math.min(...deps.map((s) => s.rets[0].x1)) + xb : xa + xb) / 2, (ALT + PROF - 0.3) / 2, 46.48, xb - (deps.length ? Math.min(...deps.map((s) => s.rets[0].x1)) : xa), PROF - 0.3 - ALT, ESP, 0, '#ECE8E0');
    // passarela do térreo (o 7º degrau): laje de 0,3 m de x do salão inteiro
    Ia.add('caixa', (H.x1 + H.x2) / 2, PROF - 0.155, (WZ1 + Z_PASSARELA) / 2, H.x2 - H.x1, 0.3, Z_PASSARELA - WZ1, 0, '#C9CED6');
    Ia.add('caixa', (H.x1 + H.x2) / 2, PROF - 0.15, Z_PASSARELA - 0.03, H.x2 - H.x1, 0.31, 0.07, 0, VERDE);
    // gradil da passarela, com vãos nas escadinhas e no alto da escada do canto nordeste
    const esc = salaPorId.get('c1-escada')?.rets[0];
    const vaosP = corredores.map((c) => [c - 0.55, c + 0.55]);
    if (esc) vaosP.push([esc.x1, esc.x2 + 1]);
    gradilComVaos(arqAlto, 'x', Z_PASSARELA, H.x1, H.x2, vaosP, PROF, PROF + 1.05);

    // corrimão branco no meio das escadinhas (cortado na altura dos depósitos)
    const yEm = (z) => Y0_FIL + (zF0 - z) / PISADA * ESPELHO;
    const corrimao = [], corrimaoAlto = [];
    for (const c of corredores) {
      corrimao.push([V3(c, Y0_FIL + 0.9, zF0), V3(c, yEm(ZDEP) + 0.9, ZDEP)]);
      corrimaoAlto.push([V3(c, yEm(ZDEP) + 0.9, ZDEP), V3(c, PROF + 0.9, Z_PASSARELA)]);
    }
    // pontas inclinadas (verdes) com corrimão diagonal
    for (const xe of [xa + 0.075, xb - 0.075]) {
      for (let k = 0; k < N_FIL; k++) {
        const zf = zFk(k), zb = zf - PISADA, zc = (zf + zb) / 2, topo = yK(k) + 0.9;
        if (zb >= ZDEP - 0.01) I.add('caixa', xe, topo / 2, zc, 0.15, topo, PISADA, 0, VERDE);
        else Ia.add('caixa', xe, (ALT + topo) / 2, zc, 0.15, topo - ALT, PISADA, 0, VERDE);
      }
      corrimao.push([V3(xe, Y0_FIL + 0.9, A.z2), V3(xe, yEm(ZDEP) + 0.9, ZDEP)]);
      corrimaoAlto.push([V3(xe, yEm(ZDEP) + 0.9, ZDEP), V3(xe, yK(N_FIL - 1) + 0.9, Z_PASSARELA)]);
    }
    g.add(barras(corrimao, 0.05, BRANCO));
    arqAlto.add(barras(corrimaoAlto, 0.05, BRANCO));
  }

  // ---------- lado sul (na quadra): meio-fio, gradil com 2 passagens, passarela e bancos ----------
  {
    const xa = A.x1, xb = A.x2;
    const zC = P.z1, zC2 = zC + 0.15, zP2 = 73.29, zB2 = 73.78;
    const xRampa = 37.03;                                   // fim da rampa do oeste (a rampa vem de ESCADAS)
    const xIniGradil = 33.4;                                // antes disso a rampa ainda está baixa: dá para subir pela frente
    const passagens = [[39.9, 41.1], [55.9, 57.1]];
    const fora = (x1, x2) => { // trechos de [x1,x2] fora das passagens
      const out = []; let ini = x1;
      for (const [a, b] of passagens) { if (a > ini) out.push([ini, Math.min(a, x2)]); ini = Math.max(ini, b); }
      if (x2 > ini) out.push([ini, x2]);
      return out;
    };
    for (const [a, b] of fora(xIniGradil, xb)) {
      I.add('caixa', (a + b) / 2, 0.075, (zC + zC2) / 2, b - a, 0.15, zC2 - zC, 0, CONCRETO);
      gradil(g, a, zC + 0.075, b, zC + 0.075, 0.15, 1.25);
    }
    // passarela plana a +0,6 (nas passagens ela vem até a beira, onde chegam os degraus)
    I.add('caixa', (xRampa + xb) / 2, 0.3, (zC2 + zP2) / 2, xb - xRampa, 0.6, zP2 - zC2, 0, CONCRETO);
    for (const [a, b] of passagens) I.add('caixa', (a + b) / 2, 0.3, (zC + zC2) / 2, b - a, 0.6, zC2 - zC, 0, CONCRETO);
    // dois degraus baixos de banco, encostados na parede sul
    for (const [za, zb, y] of [[zP2, zB2, 1.0], [zB2, WZ2 - ESP / 2, 1.4]]) {
      I.add('caixa', (xa + xb) / 2, y / 2, (za + zb) / 2, xb - xa, y, zb - za, 0, y < 1.2 ? VERDE2 : VERDE);
      I.add('caixa', (xa + xb) / 2, y + 0.006, za + 0.04, xb - xa, 0.012, 0.08, 0, AMARELO);
      for (let x = xa + 0.4; x < xb - 0.4; x += 0.55) if (r() < 0.3) torcedor(I, r, x, y, (za + zb) / 2 + 0.05, -1);
    }
  }

  // ---------- paredes do salão: 4 lados em faixas de altura ----------
  // n: z = WZ1 (olha para +z); s: z = WZ2 (olha -z); o: x = WX1 (olha +x); l: x = WX2 (olha -x)
  const LADOS = {
    n: { eixo: 'x', fixo: WZ1, a: WX1, b: WX2, rot: 0, sg: 1 },
    s: { eixo: 'x', fixo: WZ2, a: WX1, b: WX2, rot: Math.PI, sg: -1 },
    o: { eixo: 'z', fixo: WX1, a: WZ1, b: WZ2, rot: Math.PI / 2, sg: 1 },
    l: { eixo: 'z', fixo: WX2, a: WZ1, b: WZ2, rot: -Math.PI / 2, sg: -1 },
  };
  /** grupo da faixa do lado k onde fica a altura y */
  const faixaDe = (k, y) => lados[k][Math.max(0, FAIXAS.findIndex(([y1, y2]) => y >= y1 - 1e-6 && y < y2 - 1e-6))];
  /** trecho de parede do lado k, de t1 a t2 no eixo, entre y1 e y2 (quebra nas faixas e na cor) */
  const parede = (k, t1, t2, y1, y2) => {
    const L = LADOS[k];
    for (const [f1, f2] of FAIXAS) {
      for (const [c1, c2, cor] of [[0, Y_VERDE, VERDE], [Y_VERDE, CHAPA, ESCURO]]) {
        const a = Math.max(y1, f1, c1), b = Math.min(y2, f2, c2);
        if (b - a < 0.01) continue;
        const Ii = inst(faixaDe(k, a));
        if (L.eixo === 'x') Ii.add('caixa', (t1 + t2) / 2, (a + b) / 2, L.fixo, t2 - t1 + ESP, b - a, ESP, 0, cor);
        else Ii.add('caixa', L.fixo, (a + b) / 2, (t1 + t2) / 2, ESP, b - a, t2 - t1 + ESP, 0, cor);
      }
    }
  };
  /** posição de um ponto a "o" metros ao longo do lado k, afastado "d" da parede para dentro */
  const naParede = (k, o, d) => {
    const L = LADOS[k];
    return L.eixo === 'x' ? [o, L.fixo + L.sg * d] : [L.fixo + L.sg * d, o];
  };
  const zPortaoE = 68.41;                                  // daqui para o sul o leste é aberto (patamar da escada da entrada)
  // embaixo do térreo (2,3 a 4,4)
  parede('n', WX1, WX2, ALT, PROF);
  parede('o', WZ1, WZ2, ALT, PROF);
  parede('s', WX1, WX2, ALT, PROF);
  parede('l', WZ1, zPortaoE, ALT, PROF);
  // acima do térreo: norte e oeste fechados até o telhado; sul e leste abertos (sacadas) até 7,0
  parede('n', WX1, WX2, PROF, CHAPA);
  parede('o', WZ1, WZ2, PROF, CHAPA);
  parede('s', WX1, WX2, Y_VERDE, CHAPA);
  parede('l', WZ1, WZ2, Y_VERDE, CHAPA);
  // guarda-corpo das sacadas do térreo (gradil branco a 4,4)
  gradil(lados.s[2], 29.6, WZ2 - 0.1, H.x2, WZ2 - 0.1, PROF, PROF + 1.05);
  gradil(lados.l[2], WX2 - 0.1, Z_PASSARELA, WX2 - 0.1, 72.93, PROF, PROF + 1.05);
  // beira do corredor leste sobre o poço da escada da entrada
  const e1 = salaPorId.get('c1-escada-se')?.rets[0];
  if (e1) gradil(lados.l[2], H.x2, e1.z1 + 0.05, e1.x2, e1.z1 + 0.05, PROF, PROF + 1.05);

  // faixas de placas: 7,05-7,95 em todas as paredes, mais 6,0-6,9 na do norte
  {
    let iF = 0;
    for (const [k, L] of Object.entries(LADOS)) {
      for (const [y1, y2, so] of [[7.05, 7.95, false], [6.0, 6.9, true]]) {
        if (so && k !== 'n') continue;
        const comp = L.b - L.a, wF = 2.5, n = Math.floor((comp - 2) / (wF + 0.25));
        const ini = (L.a + L.b) / 2 - ((n - 1) * (wF + 0.25)) / 2;
        for (let i = 0; i < n; i++) {
          const o = ini + i * (wF + 0.25);
          if (k === 'l' && !so && Math.abs(o - cz) < 2.2) continue;   // lugar do placar
          const [x, z] = naParede(k, o, ESP / 2 + 0.03);
          painel(faixaDe(k, y1), matPlaca(PLACAS[iF++ % PLACAS.length]), x, z, wF, y1, y2, L.rot);
        }
      }
    }
    // placar eletrônico na parede leste
    const [xp, zp] = naParede('l', cz, ESP / 2 + 0.06);
    painel(faixaDe('l', 6.8), new THREE.MeshBasicMaterial({ map: texturaPlacar() }), xp, zp, 3.6, 6.8, 8.4, LADOS.l.rot);
    // placas na parede sul, embaixo da sacada (atrás dos bancos)
    let iS = 3;
    for (let x = H.x1 + 3; x < H.x2 - 2; x += 3.1) {
      const [px, pz] = naParede('s', x, ESP / 2 + 0.03);
      painel(faixaDe('s', 2.6), matPlaca(PLACAS[iS++ % PLACAS.length]), px, pz, 2.8, 2.6, 3.45, LADOS.s.rot);
    }
  }

  // ---------- leste: painel "CALDEIRÃO" com vãos nas portas dos vestiários ----------
  {
    const matMural = new THREE.MeshLambertMaterial({ map: texturaMural() });
    const xE = WX2 - ESP / 2 - 0.02, zA = 53.7, zB = 68.2, Wm = zB - zA, yM1 = 0.6, yM2 = PROF;
    const portas = (PORTAS.C1 || []).filter((p) => p[0] === 960).map((p) => {
      const z = paraMundo('C1', p[0], p[1]).z, m = (p[2] || 1.7) / 2;
      return [z - m, z + m];
    }).filter(([a, b]) => b > zA && a < zB).sort((p1, p2) => p1[0] - p2[0]);
    const trechos = []; let ini = zA;
    for (const [a, b] of portas) { if (a > ini) trechos.push([ini, a]); ini = Math.max(ini, b); }
    if (zB > ini) trechos.push([ini, zB]);
    const vCorte = (ALT - yM1) / (yM2 - yM1), vPorta = (2.12 - yM1) / (yM2 - yM1);
    // olhando para o leste, a textura vai de zA (u=0, esquerda) até zB (u=1)
    const u = (z) => (z - zA) / Wm;
    for (const [a, b] of trechos) painel(lados.l[0], matMural, xE, (a + b) / 2, b - a, yM1, ALT, -Math.PI / 2, 0, vCorte, u(a), u(b));
    for (const [a, b] of portas) painel(lados.l[0], matMural, xE, (a + b) / 2, b - a, 2.12, ALT, -Math.PI / 2, vPorta, vCorte, u(a), u(b));
    painel(lados.l[1], matMural, xE, (zA + zB) / 2, Wm, ALT, yM2, -Math.PI / 2, vCorte, 1);
    inst(lados.l[0]).add('caixa', xE + 0.01, yM1 / 2, (zA + zB) / 2, 0.03, yM1, Wm, 0, VERDE);
  }

  // ---------- oeste: painel azul e a faixa "Sistema Fiep | SESI" ----------
  {
    const xW = WX1 + ESP / 2 + 0.02;
    painel(lados.o[0], matLiso('#1E5FB8'), xW, 60.0, 13.0, 0.6, 2.2, Math.PI / 2);
    painel(lados.o[1], new THREE.MeshBasicMaterial({ map: texturaFaixaFiep() }), xW, 60.0, 10, 2.45, 3.4, Math.PI / 2);
  }

  // ---------- treliça espacial (módulo 3 m), chapa e refletores ----------
  {
    const M = 3.0;
    const nx = Math.floor((H.x2 - H.x1) / M), nz = Math.floor((H.z2 - H.z1) / M);
    const ox = H.x1 + ((H.x2 - H.x1) - nx * M) / 2, oz = H.z1 + ((H.z2 - H.z1) - nz * M) / 2;
    const banzos = [], diag = [];
    for (let i = 0; i <= nx; i++) banzos.push([V3(ox + i * M, TRUSS_BAIXO, oz), V3(ox + i * M, TRUSS_BAIXO, oz + nz * M)]);
    for (let j = 0; j <= nz; j++) banzos.push([V3(ox, TRUSS_BAIXO, oz + j * M), V3(ox + nx * M, TRUSS_BAIXO, oz + j * M)]);
    for (let i = 0; i < nx; i++) banzos.push([V3(ox + (i + 0.5) * M, TRUSS_TOPO, oz + M / 2), V3(ox + (i + 0.5) * M, TRUSS_TOPO, oz + (nz - 0.5) * M)]);
    for (let j = 0; j < nz; j++) banzos.push([V3(ox + M / 2, TRUSS_TOPO, oz + (j + 0.5) * M), V3(ox + (nx - 0.5) * M, TRUSS_TOPO, oz + (j + 0.5) * M)]);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const t = V3(ox + (i + 0.5) * M, TRUSS_TOPO, oz + (j + 0.5) * M);
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) diag.push([V3(ox + (i + a) * M, TRUSS_BAIXO, oz + (j + b) * M), t]);
    }
    teto.add(barras(banzos, 0.08, TRELICA), barras(diag, 0.06, TRELICA));
    const chapa = new THREE.Mesh(new THREE.PlaneGeometry(WX2 - WX1, WZ2 - WZ1), matLiso('#8A929C'));
    chapa.rotation.x = Math.PI / 2; chapa.position.set((WX1 + WX2) / 2, CHAPA, (WZ1 + WZ2) / 2); teto.add(chapa);
    const pos = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) pos.push([ox + (i + 0.5) * M, oz + (j + 0.5) * M]);
    const leds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), pos.length);
    const m4 = new THREE.Matrix4();
    pos.forEach(([x, z], k) => leds.setMatrixAt(k, m4.makeTranslation(x, TRUSS_BAIXO - 0.08, z)));
    leds.computeBoundingSphere();
    teto.add(leds);

    // redes penduradas na treliça (7,0 a 9,4)
    const matRede = new THREE.MeshBasicMaterial({ map: texturaRede(), alphaTest: 0.3, side: THREE.DoubleSide });
    const rede = (x, z, comp, rot) => painel(teto, matRede, x, z, comp, Y_VERDE, TRUSS_BAIXO, rot, 0, 1, 0, comp / 8);
    rede((H.x1 + H.x2) / 2, 47.2, H.x2 - H.x1 - 0.4, 0);
    rede((H.x1 + H.x2) / 2, 74.5, H.x2 - H.x1 - 0.4, 0);
    rede(33.2, (47.2 + 74.5) / 2, 74.5 - 47.2, Math.PI / 2);
    rede(63.8, (47.2 + 74.5) / 2, 74.5 - 47.2, Math.PI / 2);
  }

  // ---------- monta as instâncias de cada grupo ----------
  for (const [grp, ii] of insts) {
    const alto = grp === teto || lados.n.slice(2).includes(grp) || lados.s.slice(2).includes(grp) || lados.l.slice(2).includes(grp) || lados.o.slice(2).includes(grp);
    ii.construir(grp, { sombra: !alto });
  }
  teto.traverse((o) => { o.castShadow = false; });

  // ---------- visibilidade ----------
  const dentroH = (x, z, m = 0) => x > H.x1 + m && x < H.x2 - m && z > H.z1 + m && z < H.z2 - m;
  return {
    /**
     * camPos e jogador em coordenadas do MUNDO (jogador.x, .y, .z).
     * - teto: só com a câmera baixa dentro do salão e o jogador lá dentro;
     * - paredes do lado da câmera (de fora): só as faixas até a altura do jogador;
     * - parte alta da arquibancada: some com o jogador embaixo dela (depósitos, corredor de trás).
     */
    atualizar(cam, jog) {
      if (!cam) return;
      const j = jog && typeof jog === 'object' ? jog : null;
      const camY = cam.y - Y_MUNDO;
      const jy = j ? (j.y ?? 0) - Y_MUNDO : PROF;
      const jDentro = !!j && dentroH(j.x, j.z);
      teto.visible = jDentro && dentroH(cam.x, cam.z, 0.5) && camY < 9.0;
      const camDentro = dentroH(cam.x, cam.z);
      const perto = {
        n: !camDentro && cam.z < H.z1,
        s: !camDentro && cam.z > H.z2,
        o: !camDentro && cam.x < H.x1,
        l: !camDentro && cam.x > H.x2,
      };
      const lim = jy + 2.35;
      for (const k of ['n', 's', 'l', 'o']) {
        lados[k].forEach((f, i) => { f.visible = i === 0 || !perto[k] || FAIXAS[i][1] <= lim; });
      }
      arqAlto.visible = !(j && jy < 2.5 && j.z < 49.7 && j.x > 27.3 && j.x < 69.3);
    },
  };
}
