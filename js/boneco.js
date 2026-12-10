// Boneco low-poly feito de primitivas, com animação de andar.
import * as THREE from 'three';
import { rotuloSprite } from './cena.js';

const mats = new Map();
function mat(cor) {
  if (!mats.has(cor)) mats.set(cor, new THREE.MeshLambertMaterial({ color: cor, flatShading: true }));
  return mats.get(cor);
}
const geo = {
  perna: new THREE.BoxGeometry(0.22, 0.7, 0.24).translate(0, -0.35, 0),
  sapato: new THREE.BoxGeometry(0.25, 0.12, 0.34),
  corpo: new THREE.BoxGeometry(0.58, 0.66, 0.34),
  braco: new THREE.BoxGeometry(0.17, 0.56, 0.19).translate(0, -0.28, 0),
  mao: new THREE.IcosahedronGeometry(0.1, 0),
  cabeca: new THREE.IcosahedronGeometry(0.31, 1),
  cabelo: new THREE.SphereGeometry(0.335, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  olho: new THREE.BoxGeometry(0.07, 0.09, 0.04),
  bone: new THREE.CylinderGeometry(0.34, 0.34, 0.14, 10),
  aba: new THREE.BoxGeometry(0.4, 0.04, 0.3),
  seta: new THREE.ConeGeometry(0.22, 0.42, 4),
};

/**
 * cores: { camisa, calca, pele, cabelo }
 * opcoes: { nome, guia:boolean, marcador:'!'|'?'|null }
 */
export function criarBoneco(cores, opcoes = {}) {
  const g = new THREE.Group();
  const corpoG = new THREE.Group();
  g.add(corpoG);
  const add = (geom, cor, x, y, z, pai = corpoG) => {
    const m = new THREE.Mesh(geom, mat(cor)); m.position.set(x, y, z); m.castShadow = true; pai.add(m); return m;
  };
  const perna = (x) => {
    const p = new THREE.Group(); p.position.set(x, 0.78, 0); corpoG.add(p);
    add(geo.perna, cores.calca || '#2E3A59', 0, 0, 0, p);
    add(geo.sapato, '#26262B', 0, -0.72, 0.05, p);
    return p;
  };
  const pe = perna(-0.13), pd = perna(0.13);
  add(geo.corpo, cores.camisa, 0, 1.1, 0);
  const braco = (x) => {
    const b = new THREE.Group(); b.position.set(x, 1.38, 0); corpoG.add(b);
    add(geo.braco, cores.camisa, 0, 0, 0, b);
    add(geo.mao, cores.pele, 0, -0.6, 0, b);
    return b;
  };
  const be = braco(-0.38), bd = braco(0.38);
  const cabeca = new THREE.Group(); cabeca.position.y = 1.72; corpoG.add(cabeca);
  add(geo.cabeca, cores.pele, 0, 0, 0, cabeca);
  const cab = add(geo.cabelo, cores.cabelo, 0, 0.04, -0.02, cabeca); cab.scale.set(1, 0.9, 1.05);
  add(geo.olho, '#1A1A1A', -0.11, 0.02, 0.29, cabeca);
  add(geo.olho, '#1A1A1A', 0.11, 0.02, 0.29, cabeca);

  if (opcoes.guia) {
    add(geo.bone, '#FF8A3D', 0, 0.24, 0, cabeca);
    add(geo.aba, '#FF8A3D', 0, 0.2, 0.26, cabeca);
    // colete
    const colete = add(new THREE.BoxGeometry(0.62, 0.5, 0.37), '#FFD23F', 0, 1.14, 0); colete.castShadow = false;
  }
  let marcador = null;
  if (opcoes.marcador) {
    marcador = new THREE.Mesh(geo.seta, new THREE.MeshBasicMaterial({ color: opcoes.marcador === '!' ? '#FF8A3D' : '#2E86DE' }));
    marcador.rotation.x = Math.PI; marcador.position.y = 2.75; g.add(marcador);
  }
  if (opcoes.nome) {
    const r = rotuloSprite(opcoes.nome, { tamanho: 0.42, fundo: opcoes.guia ? '#FF8A3D' : 'rgba(255,255,255,0.92)', cor: opcoes.guia ? '#fff' : '#1d2433' });
    r.position.y = 2.35; g.add(r);
  }
  g.scale.setScalar(1.15);

  let fase = 0, t = 0;
  g.userData.animar = (dt, vel) => {
    t += dt;
    const andando = vel > 0.2;
    fase += dt * (andando ? 6 + vel * 1.4 : 0);
    const amp = andando ? Math.min(0.75, 0.25 + vel * 0.12) : 0;
    const s = Math.sin(fase) * amp;
    pe.rotation.x = s; pd.rotation.x = -s; be.rotation.x = -s * 0.9; bd.rotation.x = s * 0.9;
    corpoG.position.y = andando ? Math.abs(Math.cos(fase)) * 0.06 : Math.sin(t * 2) * 0.015;
    if (!andando) { pe.rotation.x *= 0.8; pd.rotation.x *= 0.8; }
    if (marcador) { marcador.position.y = 2.75 + Math.sin(t * 3) * 0.12; marcador.rotation.y += dt * 2; }
  };
  g.userData.acenar = () => { bd.rotation.z = -2.4; setTimeout(() => (bd.rotation.z = 0), 900); };
  return g;
}
