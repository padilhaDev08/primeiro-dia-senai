// Primeiro Dia — jogo principal
import * as THREE from 'three';
import { ENTRADA, NIVEIS } from '../dados/planta.js';
import { VETERANOS } from '../dados/veteranos.js';
import { MISSOES, PATENTES } from '../dados/missoes.js';
import { FOTOS } from '../dados/fotos.js';
import * as M from './mapa.js';
import { construirCena } from './cena.js';
import { alturaTerreno } from './relevo.js';
import { criarBoneco } from './boneco.js';
import { criarControles } from './controles.js';
import { desenharMinimapa, toqueParaMundo } from './minimapa.js';
import { carregar, salvar } from './armazenamento.js';

const $ = (s) => document.querySelector(s);
const dados = carregar();
dados.missoes ||= {};
dados.conversas ||= {};

const CORES = {
  camisa: ['#2F6FDE', '#E4572E', '#2BAE66', '#8E44AD', '#F2A007', '#16A3B5', '#E0457B', '#3B3B4F'],
  cabelo: ['#1B1B1B', '#4A2C1A', '#8A5A2B', '#D9A441', '#B23A48', '#6C7A89'],
  pele: ['#FFDBAC', '#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#5C3A1E'],
};
let perfil = dados.perfil || { nome: '', cores: { camisa: CORES.camisa[0], cabelo: CORES.cabelo[0], pele: CORES.pele[1], calca: '#2E3A59' } };

const lerpAng = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------------------------------------------------------------------
// Renderização
// ---------------------------------------------------------------------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#tela'), antialias: true });
} catch (e) {
  $('#carregando').hidden = true; $('#erro').hidden = false;
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const CEU = new THREE.Color('#BFE3F5');
scene.background = CEU.clone();
scene.fog = new THREE.Fog(CEU.clone(), 70, 170);
const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 500);
scene.add(new THREE.HemisphereLight('#ffffff', '#8a9a7a', 1.7));
const sol = new THREE.DirectionalLight('#fff4e0', 2.2);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 130 });
sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03;
scene.add(sol, sol.target);

try { await document.fonts.load('800 30px Nunito'); } catch { /* segue com fonte do sistema */ }
const mundo = construirCena(scene);

// ---------------------------------------------------------------------
// Personagens
// ---------------------------------------------------------------------
const jogador = { x: ENTRADA.x, z: ENTRADA.z - 1.6, nivel: 0, y: 0, rot: Math.PI, obj: null };
jogador.y = M.alturaEm(0, jogador.x, jogador.z);
function montarJogador() {
  if (jogador.obj) scene.remove(jogador.obj);
  jogador.obj = criarBoneco(perfil.cores);
  scene.add(jogador.obj);
}
montarJogador();

const guia = { x: 0, z: 0, nivel: 0, y: 0, rot: 0, visivel: false };
guia.obj = criarBoneco({ camisa: '#1F3C88', calca: '#2E3A59', pele: '#E0AC69', cabelo: '#2A1A10' }, { guia: true, nome: 'Guia', marcador: '!' });
guia.obj.visible = false;
scene.add(guia.obj);

const veteranos = VETERANOS.map((v) => {
  let p;
  if (v.sala) {
    const s = M.salaPorId.get(v.sala);
    const base = M.pontoDaSala(s);
    p = { x: base.x + (v.dx || 0), z: base.z + (v.dz || 0), nivel: s.nivel };
    if (!M.livre(p.nivel, p.x, p.z, 0.3)) p = base;
  } else p = { x: v.x, z: v.z, nivel: v.nivel };
  const obj = criarBoneco(v.cores, { nome: v.nome, marcador: '?' });
  p.y = M.alturaEm(p.nivel, p.x, p.z);
  const sv = M.salaPorIdx(M.salaEm(p.nivel, p.x, p.z));
  p.folha = sv && !sv.externo ? sv.folha : null;
  obj.position.set(p.x, p.y, p.z);
  obj.rotation.y = (v.nome.length * 1.7) % (Math.PI * 2);
  obj.traverse((o) => (o.userData.npc = v.id));
  scene.add(obj);
  return { ...v, ...p, obj, rot: obj.rotation.y };
});

// ---------------------------------------------------------------------
// Rota: pontinhos no chão + farol no destino
// ---------------------------------------------------------------------
const rotaVisual = new THREE.Group();
scene.add(rotaVisual);
const geoPonto = new THREE.CircleGeometry(0.17, 10).rotateX(-Math.PI / 2);
const matPonto = new THREE.MeshBasicMaterial({ color: '#FF6B1A' });
const farol = new THREE.Group();
const feixe = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#FF8A3D', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
feixe.position.y = 7;
const anel = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FF6B1A' }));
anel.position.y = 0.09;
farol.add(feixe, anel); farol.visible = false; scene.add(farol);
const alvoToque = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }));
alvoToque.position.y = 0.09; alvoToque.visible = false; scene.add(alvoToque);

function prepararTrecho(t) {
  t.acc = [0];
  for (let i = 1; i < t.pts.length; i++) t.acc.push(t.acc[i - 1] + dist(t.pts[i], t.pts[i - 1]));
  t.len = t.acc[t.acc.length - 1];
}
function pontoEm(t, s) {
  s = Math.max(0, Math.min(t.len, s));
  let i = 1;
  while (i < t.pts.length - 1 && t.acc[i] < s) i++;
  const a = t.pts[i - 1] || t.pts[0], b = t.pts[i] || a;
  const seg = t.acc[i] - t.acc[i - 1] || 1;
  const f = Math.min(1, Math.max(0, (s - t.acc[i - 1]) / seg));
  const x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
  const n = a.nivel ?? t.nivel;
  return { x, z, dx: b.x - a.x, dz: b.z - a.z, nivel: n, y: M.alturaEm(n, x, z) };
}

/** folha (prédio) do ponto, para esconder junto com o andar dele; null = pátio */
function folhaEm(nivel, x, z) {
  const s = M.salaPorIdx(M.salaEm(nivel, x, z));
  return s && !s.externo ? s.folha : null;
}

/** junta os trechos de uma rota num caminho só (cada ponto sabe a sua camada) */
function juntarTrechos(r) {
  const pts = [];
  for (const t of r.trechos) for (const p of t.pts) pts.push({ x: p.x, z: p.z, nivel: t.nivel });
  const t = { nivel: r.trechos[0].nivel, pts };
  prepararTrecho(t);
  return t;
}

function desenharRota() {
  rotaVisual.clear();
  if (!rotaAtual) { farol.visible = false; return; }
  // pontinhos agrupados pelo prédio onde estão (somem junto com o andar escondido)
  const porFolha = new Map();
  for (const t of rotaAtual.r.trechos) {
    for (let s = 0.6; s < t.len; s += 0.9) {
      const p = pontoEm(t, s), f = folhaEm(t.nivel, p.x, p.z);
      (porFolha.get(f) || porFolha.set(f, []).get(f)).push(p);
    }
  }
  const m4 = new THREE.Matrix4();
  for (const [f, pts] of porFolha) {
    const im = new THREE.InstancedMesh(geoPonto, matPonto, pts.length);
    pts.forEach((p, i) => { m4.makeTranslation(p.x, p.y + 0.085, p.z); im.setMatrixAt(i, m4); });
    im.userData.folha = f;
    rotaVisual.add(im);
  }
  const d = rotaAtual.destino;
  farol.position.set(d.x, d.y ?? M.alturaEm(d.nivel, d.x, d.z), d.z);
  farol.userData.folha = folhaEm(d.nivel, d.x, d.z);
  farol.visible = true;
}

// ---------------------------------------------------------------------
// Estado do jogo
// ---------------------------------------------------------------------
let rotaAtual = null;     // levando até um destino com o Guia
let caminhoLivre = null;  // tocou no chão: andar até o ponto
let conversa = null;
let vitrine = true;       // câmera de frente na tela de boas-vindas

// um mundo só: some só o que está num andar escondido pela vista em corte
function aplicarVisibilidade() {
  for (const v of veteranos) v.obj.visible = !v.folha || mundo.folhaVisivel(v.folha);
  for (const c of rotaVisual.children) c.visible = !c.userData.folha || mundo.folhaVisivel(c.userData.folha);
  farol.visible = !!rotaAtual && !rotaAtual.chegou && (!farol.userData.folha || mundo.folhaVisivel(farol.userData.folha));
}

/** põe o jogador em (x, z), na camada andável mais perto da altura y (ou a dada) */
function teleportar(x, z, nivel = null, y = null) {
  jogador.x = x; jogador.z = z;
  jogador.nivel = nivel ?? M.camadaMaisPerto(x, z, y);
  jogador.y = M.alturaEm(jogador.nivel, x, z);
  caminhoLivre = null; alvoToque.visible = false;
}
/** depois de mudar jogador.x/z/nivel "na mão": acerta camada e altura */
function sincronizar() {
  jogador.nivel = M.camadaEm(jogador.nivel, jogador.x, jogador.z, null);
  jogador.y = M.alturaEm(jogador.nivel, jogador.x, jogador.z);
}

// ---------------------------------------------------------------------
// Interface: toast, painéis
// ---------------------------------------------------------------------
let toastTimer;
function toast(msg, festa = false) {
  const t = $('#toast');
  t.textContent = msg; t.classList.toggle('festa', festa); t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}
function abrirPainel(id) {
  fecharPaineis();
  $(id).hidden = false;
  if (id === '#painel-busca') { $('#busca').value = ''; mostrarResultados(''); setTimeout(() => $('#busca').focus(), 60); }
  if (id === '#painel-missoes') atualizarPlacar();
}
function fecharPaineis() {
  $('#painel-busca').hidden = true; $('#painel-missoes').hidden = true;
  $('#minimapa-btn').classList.remove('expandido');
}
document.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fecharPaineis));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { fecharPaineis(); fecharConversa(); }
  if (e.key === '/' && !e.target.closest('input')) { e.preventDefault(); abrirPainel('#painel-busca'); }
});
$('#btn-para-onde').addEventListener('click', () => abrirPainel('#painel-busca'));
$('#btn-missoes').addEventListener('click', () => abrirPainel('#painel-missoes'));

// ---------- busca ----------
const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const indice = M.salas.filter((s) => s.listar).map((s) => {
  const base = normalizar([s.nome, ...(s.apelidos || [])].join(' '));
  return { s, txt: `${base} bloco ${s.bloco.toLowerCase()} ${normalizar(s.rotuloTipo)}`, nums: (base.match(/\d+/g) || []).map(Number) };
});
const IGNORAR = new Set(['de', 'da', 'do', 'a', 'o', 'e', 'na', 'no', 'onde', 'fica', 'qual', 'é', 'e', 'sala?']);
function buscar(q) {
  const toks = normalizar(q).replace(/([a-z])(\d)/g, '$1 $2').split(/[\s,?!.]+/).filter((t) => t && !IGNORAR.has(t));
  if (!toks.length) return [...indice].sort((a, b) => a.s.bloco.localeCompare(b.s.bloco) || a.s.nome.localeCompare(b.s.nome)).map((x) => x.s);
  const res = [];
  for (const it of indice) {
    let pts = 0, ok = true;
    for (const t of toks) {
      if (/^\d+$/.test(t)) { if (it.nums.includes(Number(t))) pts += 3; else { ok = false; break; } continue; }
      const re = new RegExp(`(^|[\\s(])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
      if (re.test(it.txt)) pts += normalizar(it.s.nome).startsWith(t) ? 3 : 1; else { ok = false; break; }
    }
    if (ok) res.push({ s: it.s, pts });
  }
  return res.sort((a, b) => b.pts - a.pts || a.s.nome.length - b.s.nome.length).map((x) => x.s);
}
function mostrarResultados(q) {
  const ul = $('#resultados');
  ul.replaceChildren();
  const lista = buscar(q).slice(0, 60);
  if (!lista.length) {
    const li = document.createElement('li'); li.className = 'vazio-msg';
    li.textContent = 'Não achei esse lugar. Tente outro nome, como "biblioteca" ou "sala 3".';
    ul.append(li); return;
  }
  for (const s of lista) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.innerHTML = `<span class="cor" style="background:${s.cor}"></span><span class="res-txt"><strong></strong><small></small></span>`;
    b.querySelector('strong').textContent = s.nome;
    b.querySelector('small').textContent = `Bloco ${s.bloco} · ${NIVEIS[s.nivel]} · ${s.rotuloTipo}`;
    b.addEventListener('click', () => irPara(s));
    li.append(b); ul.append(li);
  }
}
$('#busca').addEventListener('input', (e) => mostrarResultados(e.target.value));
$('#busca').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const r = buscar(e.target.value); if (r.length) irPara(r[0]); }
});
const ATALHOS = [
  ['Banheiro mais perto', () => maisPerto('banheiro')],
  ['Sala 5', () => irPara(M.salaPorId.get('d0-sala-5'))],
  ['Espaço de Convivência', () => irPara(M.salaPorId.get('d1-praca'))],
  ['Atendimento ao Aluno', () => irPara(M.salaPorId.get('b-atendimento'))],
  ['Biblioteca', () => irPara(M.salaPorId.get('b-biblioteca'))],
  ['Quadra', () => irPara(M.salaPorId.get('c1-quadra'))],
  ['Auditório', () => irPara(M.salaPorId.get('e0-auditorio'))],
];
for (const [rot, fn] of ATALHOS) {
  const b = document.createElement('button'); b.textContent = rot; b.addEventListener('click', fn); $('#atalhos').append(b);
}
function maisPerto(tipo) {
  const d = M.distanciasDe({ x: jogador.x, z: jogador.z, nivel: jogador.nivel });
  if (!d) return;
  let melhor = null, md = Infinity;
  for (const s of M.salas) {
    if (s.tipo !== tipo || !s.listar) continue;
    const p = M.pontoDaSala(s); if (!p) continue;
    const v = d(p); if (v < md) { md = v; melhor = s; }
  }
  if (melhor) irPara(melhor);
}

// ---------------------------------------------------------------------
// Guia: levar até um local
// ---------------------------------------------------------------------
/** nome para mostrar (corredores sem nome viram "Corredor do Bloco X") */
const nomeDe = (s) => s.nome || `Corredor do Bloco ${s.bloco}`;

function gerarPassos(r, sala) {
  const passos = [];
  let blocoAnt = null, ultimoNome = null;
  r.trechos.forEach((t, ti) => {
    const seq = [];
    for (const v of t.salas) { if (!seq.length || seq[seq.length - 1].v !== v) seq.push({ v, n: 1 }); else seq[seq.length - 1].n++; }
    for (const { v, n } of seq) {
      if (v < 0) continue;
      if (v === 0) {
        if (blocoAnt === null) blocoAnt = 'pátio';
        else if (blocoAnt !== 'pátio' && n > 5) { passos.push('Saia para o pátio'); blocoAnt = 'pátio'; }
        continue;
      }
      const s = M.salaPorIdx(v);
      if (s === sala) continue;
      if (blocoAnt === null) { blocoAnt = s.bloco; ultimoNome = s.nome; continue; }
      if (s.bloco !== blocoAnt) {
        passos.push(`Entre no Bloco ${s.bloco}${s.nome && s.tipo !== 'escada' ? ` (${s.nome})` : ''}`);
        blocoAnt = s.bloco; ultimoNome = s.nome; continue;
      }
      if (n >= 4 && s.nome && s.nome !== ultimoNome && s.tipo !== 'escada' && (s.tipo === 'circulacao' || s.listar)) {
        passos.push(`Passe por: ${s.nome}`); ultimoNome = s.nome;
      }
    }
    if (ti < r.trechos.length - 1) {
      // muda de camada numa escada (ou rampa) de verdade
      const desce = r.trechos[ti + 1].nivel < t.nivel;
      const fim = t.bruto[t.bruto.length - 1];
      const nome = M.ligacaoEm(fim.x, fim.z) || M.escadaDaSala(t.salas[t.salas.length - 1])?.escada.nome || 'escada';
      const txt = `${desce ? 'Desça' : 'Suba'} a ${nome}`;
      if (passos[passos.length - 1] !== txt && !(passos.length && passos[passos.length - 1].endsWith(nome))) passos.push(txt);
      else if (passos[passos.length - 1] !== txt) passos[passos.length - 1] = txt;
    }
  });
  passos.push(`Chegou: ${nomeDe(sala)}`);
  return passos;
}

function calcularRota(sala) {
  const dest = M.pontoDaSala(sala);
  if (!dest) return null;
  const r = M.rota({ x: jogador.x, z: jogador.z, nivel: jogador.nivel }, dest);
  if (!r) return null;
  r.trechos.forEach(prepararTrecho);
  return { dest, r };
}

function irPara(sala) {
  if (!sala) return;
  fecharPaineis(); fecharConversa();
  if (M.salaEm(jogador.nivel, jogador.x, jogador.z) === sala.idx) { toast(`Você já está em: ${nomeDe(sala)}`); return; }
  const c = calcularRota(sala);
  if (!c) { toast('Não encontrei um caminho até lá.'); return; }
  caminhoLivre = null; alvoToque.visible = false;
  rotaAtual = { sala, destino: c.dest, r: c.r, leg: 0, s: 0, chegou: false, auto: $('#rota-auto').checked, passos: gerarPassos(c.r, sala) };
  rotaAtual.cam = juntarTrechos(c.r);
  posicionarGuiaNoInicio();
  guia.obj.userData.acenar();
  const total = c.r.trechos.reduce((a, t) => a + t.len, 0);
  $('#rota-destino').textContent = nomeDe(sala);
  $('#rota-info').textContent = `Bloco ${sala.bloco} · ${NIVEIS[sala.nivel]} · ${Math.round(total)} m, uns ${Math.max(1, Math.round(total / 1.2 / 60))} min a pé`;
  const ol = $('#rota-passos'); ol.replaceChildren();
  for (const p of rotaAtual.passos) { const li = document.createElement('li'); li.textContent = p; ol.append(li); }
  falaGuia('Me segue! Eu te levo até lá.');
  $('#rota-card').hidden = false;
  desenharRota();
}

function posicionarGuiaNoInicio() {
  const R = rotaAtual, t = R.cam;
  R.s = Math.min(1.4, t.len);
  const p = pontoEm(t, R.s);
  guia.x = p.x; guia.z = p.z; guia.nivel = p.nivel; guia.y = p.y; guia.visivel = true;
  guia.rot = Math.atan2(jogador.x - p.x, jogador.z - p.z);
}

function recalcular() {
  const R = rotaAtual; if (!R) return;
  const c = calcularRota(R.sala);
  if (!c) { encerrarRota(); return; }
  Object.assign(R, { destino: c.dest, r: c.r, cam: juntarTrechos(c.r), leg: 0, s: 0, sj: 0 });
  posicionarGuiaNoInicio();
  desenharRota();
}

function encerrarRota() {
  rotaAtual = null; guia.visivel = false; guia.obj.visible = false;
  $('#rota-card').hidden = true;
  desenharRota();
}
$('#rota-parar').addEventListener('click', encerrarRota);
$('#rota-auto').addEventListener('change', (e) => { if (rotaAtual) rotaAtual.auto = e.target.checked; });

let falaAtual = '';
function falaGuia(txt) { if (txt !== falaAtual) { falaAtual = txt; $('#rota-fala').textContent = txt; } }

function atualizarGuia(dt) {
  const R = rotaAtual;
  if (!R) return;
  const t = R.cam;
  const dj = dist(jogador, guia), dy = Math.abs(jogador.y - guia.y);
  if (!R.chegou && (dj > 16 || (dy > 3 && dj > 3))) { recalcular(); return; }
  let vel = 0;
  if (!R.chegou) {
    if (R.s < t.len) {
      const limite = R.auto ? 3.2 : 4.8;
      if (dj < limite) { vel = R.auto ? 3.3 : 3.7; R.s = Math.min(t.len, R.s + vel * dt); }
      else falaGuia('Ei, por aqui! Vem comigo.');
    }
    const p = pontoEm(t, R.s);
    guia.x = p.x; guia.z = p.z; guia.nivel = p.nivel; guia.y = p.y;
    if (vel) {
      guia.rot = lerpAng(guia.rot, Math.atan2(p.dx, p.dz), Math.min(1, dt * 10));
      const esc = M.ligacaoEm(p.x, p.z);
      falaGuia(esc ? `Cuidado na ${esc}!` : 'Me segue! Eu te levo até lá.');
    } else guia.rot = lerpAng(guia.rot, Math.atan2(jogador.x - guia.x, jogador.z - guia.z), Math.min(1, dt * 5));
    if (R.s >= t.len - 0.01) falaGuia('Chegamos! É logo aqui.');
    const noFim = R.s >= t.len - 0.01 && (dist(jogador, R.destino) < 1.8 || (R.auto && (R.sj ?? 0) >= t.len - 1.6));
    // numa escada não basta pisar no 1º degrau da sala: só chega no fim do caminho
    const naSala = R.sala.tipo !== 'escada' && jogador.nivel === R.destino.nivel && M.salaEm(jogador.nivel, jogador.x, jogador.z) === R.sala.idx;
    if (naSala || noFim) chegar();
  } else {
    guia.rot = lerpAng(guia.rot, Math.atan2(jogador.x - guia.x, jogador.z - guia.z), Math.min(1, dt * 5));
  }
  guia.obj.position.set(guia.x, guia.y, guia.z);
  guia.obj.rotation.y = guia.rot;
  const fg = folhaEm(guia.nivel, guia.x, guia.z);
  guia.obj.visible = guia.visivel && (!fg || mundo.folhaVisivel(fg));
  guia.obj.userData.animar(dt, vel);
}

function chegar() {
  const R = rotaAtual;
  if (!R || R.chegou) return;
  R.chegou = true;
  guia.obj.userData.acenar();
  falaGuia('Chegamos!');
  rotaVisual.clear();
  const s = R.sala;
  $('#chegada-nome').textContent = nomeDe(s);
  $('#chegada-sub').textContent = `Bloco ${s.bloco} · ${NIVEIS[s.nivel]} · ${s.rotuloTipo}`;
  const foto = $('#chegada-foto');
  foto.replaceChildren();
  if (FOTOS[s.id]) {
    const img = document.createElement('img'); img.src = FOTOS[s.id]; img.alt = `Foto: ${s.nome}`;
    img.onerror = () => { foto.textContent = 'Foto não encontrada'; };
    foto.append(img);
  } else foto.textContent = 'Foto real deste local em breve. A turma pode colocar em dados/fotos.js';
  const m = MISSOES.find((x) => x.sala === s.id);
  const pm = $('#chegada-missao');
  if (m) {
    pm.hidden = false;
    pm.textContent = dados.missoes[m.id]
      ? `Missão "${m.titulo}" já concluída ✓`
      : `Missão! Na escola de verdade, procure o QR Code na porta deste local: vale ${m.pontos} pontos.`;
  } else pm.hidden = true;
  $('#chegada').hidden = false;
}
$('#chegada-ok').addEventListener('click', () => {
  $('#chegada').hidden = true;
  encerrarRota();
});

// ---------------------------------------------------------------------
// Conversa com veteranos
// ---------------------------------------------------------------------
function npcProximo(raio = 2.8) {
  let melhor = null, md = raio;
  for (const v of veteranos) {
    if (Math.abs(v.y - jogador.y) > 1.5) continue;
    const d = dist(v, jogador);
    if (d < md) { md = d; melhor = v; }
  }
  return melhor;
}
function conversar(v) {
  fecharPaineis();
  conversa = { v, i: 0 };
  v.rot = Math.atan2(jogador.x - v.x, jogador.z - v.z);
  jogador.rot = Math.atan2(v.x - jogador.x, v.z - jogador.z);
  v.obj.userData.acenar();
  if (!dados.conversas[v.id]) { dados.conversas[v.id] = Date.now(); salvar(dados); atualizarPlacar(); }
  mostrarFala();
  $('#dialogo').hidden = false;
}
function mostrarFala() {
  const { v, i } = conversa;
  $('#dlg-nome').textContent = v.nome;
  $('#dlg-papel').textContent = v.papel;
  $('#dlg-texto').textContent = v.falas[i];
  $('#dlg-contador').textContent = `${i + 1} de ${v.falas.length}`;
  $('#dlg-proximo').textContent = i < v.falas.length - 1 ? 'Próximo' : 'Valeu!';
}
function proximaFala() {
  if (!conversa) return;
  conversa.i++;
  if (conversa.i >= conversa.v.falas.length) fecharConversa(); else mostrarFala();
}
function fecharConversa() { conversa = null; $('#dialogo').hidden = true; }
$('#dlg-proximo').addEventListener('click', proximaFala);

function interagir() {
  if (!$('#boas-vindas').hidden || !$('#painel-busca').hidden) return;
  if (conversa) { proximaFala(); return; }
  const v = npcProximo();
  if (v) conversar(v);
}
$('#btn-acao').addEventListener('click', interagir);

// ---------------------------------------------------------------------
// Missões (QR Codes)
// ---------------------------------------------------------------------
const TOTAL_PONTOS = MISSOES.reduce((a, m) => a + m.pontos, 0);
const pontos = () => MISSOES.filter((m) => dados.missoes[m.id]).reduce((a, m) => a + m.pontos, 0);
function atualizarPlacar() {
  const p = pontos();
  $('#pontos').textContent = p;
  $('#placar-pontos').textContent = p;
  $('#patente').textContent = [...PATENTES].reverse().find((x) => p >= x.min).nome;
  $('#barra').style.width = `${(p / TOTAL_PONTOS) * 100}%`;
  $('#conselhos').textContent = `${Object.keys(dados.conversas).length} de ${VETERANOS.length}`;
  const ul = $('#lista-missoes');
  ul.replaceChildren();
  for (const m of MISSOES) {
    const feita = !!dados.missoes[m.id];
    const li = document.createElement('li');
    if (feita) li.className = 'feita';
    li.innerHTML = `<span class="missao-icone">${feita ? '✓' : '?'}</span><span class="missao-txt"><strong></strong><small></small></span><button class="ir">Ver caminho</button>`;
    li.querySelector('strong').textContent = `${m.titulo} · ${m.pontos} pts`;
    li.querySelector('small').textContent = feita ? 'Encontrado!' : m.dica;
    li.querySelector('.ir').addEventListener('click', () => irPara(M.salaPorId.get(m.sala)));
    ul.append(li);
  }
}
function verificarQR() {
  const u = new URL(location.href);
  const c = u.searchParams.get('qr');
  if (!c) return;
  u.searchParams.delete('qr');
  history.replaceState(null, '', u);
  const m = MISSOES.find((x) => x.codigo.toUpperCase() === c.trim().toUpperCase());
  if (!m) toast('Esse QR Code não é de nenhuma missão.');
  else if (dados.missoes[m.id]) toast(`Você já tinha achado: ${m.titulo}`);
  else { dados.missoes[m.id] = Date.now(); salvar(dados); toast(`Missão concluída: ${m.titulo}! +${m.pontos} pontos`, true); }
  atualizarPlacar();
}
$('#btn-editar').addEventListener('click', () => { fecharPaineis(); abrirBoasVindas(); });

// ---------------------------------------------------------------------
// Boas-vindas / criar boneco
// ---------------------------------------------------------------------
function abrirBoasVindas() {
  vitrine = true;
  $('#hud').hidden = true;
  $('#boas-vindas').hidden = false;
  $('#bv-nome').value = perfil.nome || '';
  for (const box of document.querySelectorAll('.amostras')) {
    const parte = box.dataset.parte;
    box.replaceChildren();
    for (const cor of CORES[parte]) {
      const b = document.createElement('button');
      b.style.background = cor; b.setAttribute('aria-label', `${parte} ${cor}`);
      b.setAttribute('aria-pressed', String(perfil.cores[parte] === cor));
      b.addEventListener('click', () => {
        perfil.cores[parte] = cor; montarJogador();
        box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      box.append(b);
    }
  }
}
$('#bv-entrar').addEventListener('click', () => {
  perfil.nome = $('#bv-nome').value.trim().slice(0, 16) || 'Calouro';
  dados.perfil = perfil; salvar(dados);
  $('#boas-vindas').hidden = true;
  $('#hud').hidden = false;
  vitrine = false;
  controles.estado.yaw = 0;
  toast(`Bem-vindo, ${perfil.nome}! Fale com o Rafa aqui do lado.`);
  aoEntrar();
});
$('#bv-nome').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#bv-entrar').click(); });

function aoEntrar() {
  verificarQR();
  const ir = new URL(location.href).searchParams.get('ir');
  if (ir && M.salaPorId.get(ir)) irPara(M.salaPorId.get(ir));
  // ?ver=id-da-sala: começa direto dentro da sala (para conferir um ambiente)
  const ver = M.salaPorId.get(new URL(location.href).searchParams.get('ver'));
  if (ver) {
    const p = M.pontoDaSala(ver);
    if (p) teleportar(p.x, p.z, p.nivel);
  }
}

// ---------------------------------------------------------------------
// Controles e toque
// ---------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const visivelDeVerdade = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const controles = criarControles($('#tela'), $('#joy'), { aoTocar, aoInteragir: interagir });

function aoTocar(cx, cy) {
  if (vitrine) return;
  const mm = $('#minimapa-btn');
  if (mm.classList.contains('expandido')) { mm.classList.remove('expandido'); return; }
  const ndc = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(veteranos.filter((v) => v.obj.visible).map((v) => v.obj), true)[0];
  if (hit) {
    const v = veteranos.find((x) => x.id === hit.object.userData.npc);
    if (v) {
      if (dist(v, jogador) < 4) conversar(v);
      else andarAte(v.x + 1.2 * Math.sin(v.rot), v.z + 1.2 * Math.cos(v.rot));
      return;
    }
  }
  // toca no piso de verdade (salas, chão, escadas); se não pegar nada, no plano da altura do jogador
  const piso = raycaster.intersectObjects(mundo.pisos.filter(visivelDeVerdade), false)[0];
  if (piso) { andarAte(piso.point.x, piso.point.z, M.camadaMaisPerto(piso.point.x, piso.point.z, piso.point.y)); return; }
  const p = new THREE.Vector3();
  plano.constant = -jogador.y;
  if (raycaster.ray.intersectPlane(plano, p)) andarAte(p.x, p.z, M.camadaMaisPerto(p.x, p.z, jogador.y));
}

function andarAte(x, z, n = jogador.nivel) {
  let alvo = { x, z };
  if (!M.livre(n, x, z)) {
    const k = M.celulaLivreProxima(n, x, z);
    if (k < 0) return;
    alvo = M.centro(k);
    if (dist(alvo, { x, z }) > 2.5) return;
  }
  const r = M.rota({ x: jogador.x, z: jogador.z, nivel: jogador.nivel }, { ...alvo, nivel: n });
  if (!r) return;
  caminhoLivre = { t: juntarTrechos(r), s: 0 };
  if (rotaAtual?.auto) { rotaAtual.auto = false; $('#rota-auto').checked = false; }
  alvoToque.position.set(alvo.x, M.alturaEm(n, alvo.x, alvo.z) + 0.09, alvo.z); alvoToque.visible = true;
}

$('#minimapa-btn').addEventListener('click', (e) => {
  const mm = $('#minimapa-btn');
  if (!mm.classList.contains('expandido')) { mm.classList.add('expandido'); return; }
  const p = toqueParaMundo($('#minimapa'), e.clientX, e.clientY);
  if (p) {
    // no mapa aparecem as duas camadas: vale a do jogador e, onde ela é vazia, a outra
    let v = M.salaEm(jogador.nivel, p.x, p.z);
    if (v < 0) v = M.salaEm(jogador.nivel === 0 ? -1 : 0, p.x, p.z);
    const s = M.salaPorIdx(v);
    if (s && s.listar) { mm.classList.remove('expandido'); irPara(s); return; }
    if (s && s.nome) { toast(`${s.nome}: não dá para ir lá pelo guia`); return; }
  }
  mm.classList.remove('expandido');
});

// ---------------------------------------------------------------------
// Laço principal
// ---------------------------------------------------------------------
let camYaw = 0.3, camPitch = 0.3, camDist = 5.5;
const relogio = new THREE.Clock();
let acumHud = 1, ultimoLocal = '';

function moverJogador(dt) {
  const e = controles.eixo();
  let vel = 0;
  if (vitrine) { jogador.rot = lerpAng(jogador.rot, 0.3, Math.min(1, dt * 4)); return 0; }
  if (e.m > 0.12) {
    caminhoLivre = null; alvoToque.visible = false;
    if (rotaAtual?.auto) { rotaAtual.auto = false; $('#rota-auto').checked = false; }
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    const dx = fx * e.y + rx * e.x, dz = fz * e.y + rz * e.x;
    const dm = Math.hypot(dx, dz) || 1;
    vel = (e.correr ? 6.5 : 4.4) * e.m;
    const raioAtual = M.livre(jogador.nivel, jogador.x, jogador.z) ? 0.28 : 0.1;
    const passos = Math.ceil((vel * dt) / 0.15);
    // cada passinho: a camada pode mudar (portal numa escada ou rampa)
    const tenta = (nx, nz) => {
      const n = M.camadaEm(jogador.nivel, nx, nz, M.alturaEm(jogador.nivel, jogador.x, jogador.z));
      if (!M.livre(n, nx, nz, raioAtual)) return false;
      jogador.x = nx; jogador.z = nz; jogador.nivel = n; return true;
    };
    for (let k = 0; k < passos; k++) {
      const sx = ((dx / dm) * vel * dt) / passos, sz = ((dz / dm) * vel * dt) / passos;
      if (!tenta(jogador.x + sx, jogador.z + sz) && !tenta(jogador.x + sx, jogador.z)) tenta(jogador.x, jogador.z + sz);
    }
    jogador.rot = lerpAng(jogador.rot, Math.atan2(dx, dz), Math.min(1, dt * 12));
  } else if (caminhoLivre) {
    vel = 4.2;
    caminhoLivre.s += vel * dt;
    const p = pontoEm(caminhoLivre.t, caminhoLivre.s);
    jogador.x = p.x; jogador.z = p.z; jogador.nivel = M.camadaEm(p.nivel, p.x, p.z, null);
    if (p.dx || p.dz) jogador.rot = lerpAng(jogador.rot, Math.atan2(p.dx, p.dz), Math.min(1, dt * 12));
    if (caminhoLivre.s >= caminhoLivre.t.len) { caminhoLivre = null; alvoToque.visible = false; }
  } else if (rotaAtual?.auto && !rotaAtual.chegou) {
    // anda sozinho pelo caminho, 1,5 m atrás do Guia (sem cortar caminho)
    const R = rotaAtual, t = R.cam;
    R.sj = Math.max(R.sj ?? 0, 0);
    const alvoS = Math.max(0, R.s - 1.5);
    if (R.sj < alvoS) {
      vel = Math.min(4.2, (alvoS - R.sj) * 4 + 1);
      R.sj = Math.min(alvoS, R.sj + vel * dt);
      const p = pontoEm(t, R.sj);
      if (dist(p, jogador) > 2.5) R.sj = projetarNoCaminho(t, jogador, R.sj);   // saiu do caminho: volta a ele
      const q = pontoEm(t, R.sj);
      jogador.x = q.x; jogador.z = q.z; jogador.nivel = M.camadaEm(q.nivel, q.x, q.z, null);
      if (q.dx || q.dz) jogador.rot = lerpAng(jogador.rot, Math.atan2(q.dx, q.dz), Math.min(1, dt * 10));
    }
  }
  return vel;
}

/** distância ao longo do caminho do ponto mais perto do jogador (perto de s0) */
function projetarNoCaminho(t, p, s0) {
  let melhor = s0, md = Infinity;
  const procura = (a, b) => {
    for (let s = Math.max(0, a); s <= Math.min(t.len, b); s += 0.25) {
      const q = pontoEm(t, s), d = dist(q, p) + Math.abs(q.y - jogador.y);
      if (d < md) { md = d; melhor = s; }
    }
  };
  procura(s0 - 6, s0 + 6);
  if (md > 2.5) procura(0, t.len);
  return melhor;
}

function atualizarHud(dt) {
  acumHud += dt;
  if (acumHud < 0.12) return;
  acumHud = 0;
  const v = M.salaEm(jogador.nivel, jogador.x, jogador.z);
  let nome = 'Pátio', sub = `Área externa · ${jogador.nivel === 0 ? 'Térreo' : 'Pátio de baixo'}`;
  if (v === 0 && jogador.nivel === -1) nome = 'Pátio de baixo';
  if (v > 0) {
    const s = M.salaPorIdx(v);
    nome = s.nome || `Corredor do Bloco ${s.bloco}`;
    sub = `Bloco ${s.bloco} · ${NIVEIS[jogador.nivel]}`;
  }
  const chave = nome + sub;
  if (chave !== ultimoLocal) { ultimoLocal = chave; $('#local-nome').textContent = nome; $('#local-sub').textContent = sub; }

  const btn = $('#btn-acao');
  const npc = conversa ? null : npcProximo();
  const txt = npc ? `Conversar com ${npc.nome}` : '';
  if (btn.textContent !== txt) btn.textContent = txt;
  btn.hidden = !txt;

  if (conversa && dist(conversa.v, jogador) > 4.5) fecharConversa();

  desenharMinimapa($('#minimapa'), {
    nivel: jogador.nivel, jogador, rota: rotaAtual && !rotaAtual.chegou ? rotaAtual.r : null,
    destino: rotaAtual?.destino, guia, expandido: $('#minimapa-btn').classList.contains('expandido'),
  });
}

function atualizarCamera(dt) {
  const st = controles.estado;
  // dentro do ginásio a câmera pode ficar quase deitada, para ver a treliça e as faixas (como nas fotos)
  const hallG = M.salaPorId.get('c1-circ')?.rets[0];
  st.pitchMin = hallG && jogador.x > hallG.x1 && jogador.x < hallG.x2 && jogador.z > hallG.z1 && jogador.z < hallG.z2 ? 0.12 : 0.45;
  if (st.pitch < st.pitchMin) st.pitch = st.pitchMin;
  const alvoYaw = vitrine ? 0.3 : st.yaw, alvoPitch = vitrine ? 0.3 : st.pitch, alvoDist = vitrine ? 5.5 : st.dist;
  const k = 1 - Math.exp(-dt * 7);
  camYaw = lerpAng(camYaw, alvoYaw, k);
  camPitch += (alvoPitch - camPitch) * k;
  camDist += (alvoDist - camDist) * k;
  const ty = jogador.y + (vitrine ? 1.35 : 1.0);
  const h = Math.cos(camPitch) * camDist;
  let ox = 0;
  if (vitrine && innerWidth > 720) ox = 1.6; // boneco à esquerda do cartão
  const cx = jogador.x + Math.sin(camYaw) * h + Math.cos(camYaw) * ox, cz = jogador.z + Math.cos(camYaw) * h - Math.sin(camYaw) * ox;
  // a câmera nunca entra no chão (nos pátios fundos ela sobe)
  const cy = Math.max(Math.sin(camPitch) * camDist + ty, alturaTerreno(cx, cz) + 0.5);
  camera.position.set(cx, cy, cz);
  camera.lookAt(jogador.x + Math.cos(camYaw) * ox, ty, jogador.z - Math.sin(camYaw) * ox);
  try { mundo.ginasio?.atualizar(camera.position, jogador); } catch (e) { console.error(e); mundo.ginasio = null; }
  mundo.atualizar(jogador, camera.position);
  aplicarVisibilidade();
  sol.position.set(jogador.x + 22, jogador.y + 42, jogador.z + 14);
  sol.target.position.set(jogador.x, jogador.y, jogador.z);
}

function redimensionar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < innerHeight ? 62 : 50;
  camera.updateProjectionMatrix();
}
addEventListener('resize', redimensionar);
redimensionar();

let primeiro = true;
function quadro() {
  const dt = Math.min(0.05, relogio.getDelta());
  const vel = moverJogador(dt);
  // altura: a do piso/degrau/terreno, suavizada
  const yAlvo = M.alturaEm(jogador.nivel, jogador.x, jogador.z);
  jogador.y = Math.abs(yAlvo - jogador.y) > 1.2 ? yAlvo : jogador.y + (yAlvo - jogador.y) * (1 - Math.exp(-dt * 14));
  jogador.obj.position.set(jogador.x, jogador.y, jogador.z);
  jogador.obj.rotation.y = jogador.rot;
  jogador.obj.userData.animar(dt, vel);
  atualizarGuia(dt);
  for (const v of veteranos) {
    if (!v.obj.visible) continue;
    v.obj.rotation.y = lerpAng(v.obj.rotation.y, v.rot, Math.min(1, dt * 6));
    v.obj.userData.animar(dt, 0);
  }
  if (alvoToque.visible) alvoToque.rotation.y += dt * 2;
  anel.scale.setScalar(1 + Math.sin(performance.now() / 300) * 0.12);
  mundo.atualizarRotulos(jogador.x, jogador.z, jogador.y);
  atualizarCamera(dt);
  atualizarHud(dt);
  renderer.render(scene, camera);
  if (primeiro) { primeiro = false; $('#carregando').hidden = true; }
  requestAnimationFrame(quadro);
}

atualizarPlacar();
if (dados.perfil) {
  vitrine = false; camYaw = 0; camPitch = controles.estado.pitch; camDist = controles.estado.dist;
  $('#hud').hidden = false;
  aoEntrar();
} else abrirBoasVindas();
requestAnimationFrame(quadro);

// Para testes no console
// teleportar(x, z, nivel?) põe o jogador num ponto; aplicar() acerta camada e altura depois de mexer em jogador.x/z
window.primeiroDia = {
  irPara: (id) => irPara(M.salaPorId.get(id)), jogador, M, mundo, camera, cam: controles.estado,
  teleportar, aplicar: sincronizar, rota: () => rotaAtual,
  auto: (v = true) => { $('#rota-auto').checked = v; if (rotaAtual) rotaAtual.auto = v; },
};
