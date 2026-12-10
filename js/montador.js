// Junta muitas caixas numa única malha (poucas chamadas de desenho = leve no celular).
import * as THREE from 'three';

const cores = new Map();
function cor(hex) {
  if (!cores.has(hex)) cores.set(hex, new THREE.Color(hex));
  return cores.get(hex);
}

export class Montador {
  /** escala: metros por repetição da textura */
  constructor(escala = 1) { this.esc = escala; this.pos = []; this.nor = []; this.uv = []; this.cor = []; }

  face(o, du, dv, n, hex) {
    const c = cor(hex), e = this.esc;
    const v = [o, [o[0] + du[0], o[1] + du[1], o[2] + du[2]], [o[0] + du[0] + dv[0], o[1] + du[1] + dv[1], o[2] + du[2] + dv[2]], [o[0] + dv[0], o[1] + dv[1], o[2] + dv[2]]];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const p = v[k];
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(n[0], n[1], n[2]);
      if (n[0]) this.uv.push(p[2] / e, p[1] / e);
      else if (n[2]) this.uv.push(p[0] / e, p[1] / e);
      else this.uv.push(p[0] / e, p[2] / e);
      this.cor.push(c.r, c.g, c.b);
    }
  }

  caixa(x1, y1, z1, x2, y2, z2, hex, { base = false, topo = true } = {}) {
    const w = x2 - x1, h = y2 - y1, d = z2 - z1;
    if (w <= 0 || h <= 0 || d <= 0) return;
    this.face([x2, y1, z2], [0, 0, -d], [0, h, 0], [1, 0, 0], hex);
    this.face([x1, y1, z1], [0, 0, d], [0, h, 0], [-1, 0, 0], hex);
    this.face([x1, y1, z2], [w, 0, 0], [0, h, 0], [0, 0, 1], hex);
    this.face([x2, y1, z1], [-w, 0, 0], [0, h, 0], [0, 0, -1], hex);
    if (topo) this.face([x1, y2, z2], [w, 0, 0], [0, 0, -d], [0, 1, 0], hex);
    if (base) this.face([x1, y1, z1], [w, 0, 0], [0, 0, d], [0, -1, 0], hex);
  }

  chao(x1, z1, x2, z2, y, hex) {
    this.face([x1, y, z2], [x2 - x1, 0, 0], [0, 0, z1 - z2], [0, 1, 0], hex);
  }

  /** painel vertical fino com face voltada para +x/-x/+z/-z */
  get vazio() { return this.pos.length === 0; }

  malha(material, { sombra = false, recebe = true } = {}) {
    if (this.vazio) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.cor, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = sombra; m.receiveShadow = recebe;
    return m;
  }
}

// ---------- objetos repetidos (móveis, carros, grade...) ----------
const GEOS = {
  caixa: new THREE.BoxGeometry(1, 1, 1),
  cilindro: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  cilindro6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  octo: new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateY(Math.PI / 8), // octógono com lados alinhados aos eixos
  disco: new THREE.CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2),   // disco de pé (eixo z)
  cone: new THREE.ConeGeometry(0.5, 1, 7),
  esfera: new THREE.IcosahedronGeometry(0.5, 1),
  bola: new THREE.IcosahedronGeometry(0.5, 0),
  aro: new THREE.TorusGeometry(0.5, 0.06, 6, 18).rotateX(Math.PI / 2),
  // prisma triangular (telhado de 2 águas): comprimento em x, base em z, altura em y (centrado)
  prisma: (() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
    g.translate(0, 0.5, 0); g.scale(1, 1 / 1.5, 1 / Math.sqrt(3)); g.translate(0, -0.5, 0);
    return g;
  })(),
};

export class Instancias {
  constructor() { this.tipos = new Map(); }
  add(geo, x, y, z, sx, sy, sz, rot, hex) {
    if (!this.tipos.has(geo)) this.tipos.set(geo, []);
    this.tipos.get(geo).push([x, y, z, sx, sy, sz, rot || 0, hex]);
  }
  construir(grupo, { sombra = true, plano = true } = {}) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), eixo = new THREE.Vector3(0, 1, 0);
    for (const [geo, lista] of this.tipos) {
      const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: plano });
      const im = new THREE.InstancedMesh(GEOS[geo], mat, lista.length);
      lista.forEach(([x, y, z, sx, sy, sz, rot, hex], i) => {
        q.setFromAxisAngle(eixo, rot); p.set(x, y, z); s.set(sx, sy, sz);
        im.setMatrixAt(i, m4.compose(p, q, s));
        im.setColorAt(i, cor(hex));
      });
      im.castShadow = sombra; im.receiveShadow = true;
      im.computeBoundingSphere();
      grupo.add(im);
    }
  }
}
