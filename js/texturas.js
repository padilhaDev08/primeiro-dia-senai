// Texturas desenhadas em canvas (sem arquivos de imagem). Quase todas em tons
// de cinza claro: a cor real vem da cor de cada peça, que "tinge" a textura.
import * as THREE from 'three';

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

function canvas(t, desenhar) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = t;
  desenhar(cv.getContext('2d'), t);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function ruido(cx, t, min, max, n, seed = 1, tam = 2) {
  const r = rng(seed);
  for (let k = 0; k < n; k++) {
    const v = Math.round(min + r() * (max - min));
    cx.fillStyle = `rgb(${v},${v},${v})`;
    cx.fillRect(Math.floor(r() * t), Math.floor(r() * t), tam, tam);
  }
}

export function criarTexturas() {
  return {
    // piso cerâmico 60x60 (textura = 1,2 m → 2x2 peças)
    piso: canvas(256, (cx, t) => {
      const r = rng(7);
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        const v = 246 + Math.floor(r() * 9);
        cx.fillStyle = `rgb(${v},${v},${v - 2})`; cx.fillRect(a * 128, b * 128, 128, 128);
      }
      ruido(cx, t, 232, 255, 1500, 3, 2);
      cx.fillStyle = '#CFCAC0';
      cx.fillRect(0, 0, t, 3); cx.fillRect(0, 128, t, 3); cx.fillRect(0, 0, 3, t); cx.fillRect(128, 0, 3, t);
    }),
    parede: canvas(128, (cx, t) => { cx.fillStyle = '#fbfbfa'; cx.fillRect(0, 0, t, t); ruido(cx, t, 238, 255, 900, 5, 1); }),
    // telha/chapa trapezoidal: nervuras verticais
    metal: canvas(256, (cx, t) => {
      for (let x = 0; x < t; x++) {
        const f = x % 32;
        const v = f < 6 ? 255 : f < 9 ? 200 : f < 26 ? 232 : f < 29 ? 212 : 245;
        cx.fillStyle = `rgb(${v},${v},${v})`; cx.fillRect(x, 0, 1, t);
      }
      ruido(cx, t, 215, 250, 400, 9, 1);
    }),
    grama: canvas(256, (cx, t) => {
      cx.fillStyle = '#e9e9e9'; cx.fillRect(0, 0, t, t);
      ruido(cx, t, 190, 255, 9000, 11, 2);
    }),
    concreto: canvas(256, (cx, t) => {
      cx.fillStyle = '#f2f2f2'; cx.fillRect(0, 0, t, t);
      ruido(cx, t, 215, 255, 6000, 13, 2);
      cx.fillStyle = '#c9c9c9'; cx.fillRect(0, 0, t, 2); cx.fillRect(0, 0, 2, t);
    }),
    // piso azul da entrada (como na foto): placas quadradas
    azulejo: canvas(256, (cx, t) => {
      const r = rng(17);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        const v = 225 + Math.floor(r() * 30);
        cx.fillStyle = `rgb(${v},${v},${v})`; cx.fillRect(a * 64, b * 64, 64, 64);
      }
      cx.fillStyle = '#9a9a9a';
      for (let k = 0; k < 4; k++) { cx.fillRect(0, k * 64, t, 2); cx.fillRect(k * 64, 0, 2, t); }
    }),
    // paver (bloquete intertravado 20x10 cm, como no pátio e na calçada da Rua Xingu)
    paver: canvas(256, (cx, t) => {
      const r = rng(29);
      cx.fillStyle = '#a8a8a8'; cx.fillRect(0, 0, t, t);
      for (let y = 0, lin = 0; y < t; y += 16, lin++) {
        for (let x = -(lin % 2) * 16; x < t; x += 32) {
          const v = 218 + Math.floor(r() * 34);
          cx.fillStyle = `rgb(${v},${v},${v})`; cx.fillRect(x + 1, y + 1, 30, 14);
        }
      }
      ruido(cx, t, 190, 250, 2500, 31, 1);
    }),
    asfalto: canvas(256, (cx, t) => { cx.fillStyle = '#d8d8d8'; cx.fillRect(0, 0, t, t); ruido(cx, t, 170, 255, 12000, 19, 2); }),
    madeira: canvas(256, (cx, t) => {
      const r = rng(23);
      for (let y = 0; y < t; y += 16) {
        const v = 220 + Math.floor(r() * 30);
        cx.fillStyle = `rgb(${v},${v},${v})`; cx.fillRect(0, y, t, 16);
        cx.fillStyle = '#b8b8b8'; cx.fillRect(0, y, t, 1);
        cx.fillRect(Math.floor(r() * t), y, 1, 16);
      }
    }),
  };
}

/** Placa com texto (letreiros da fachada, totem, outdoor) */
export function texturaTexto(linhas, { fundo = '#1E4FBF', cor = '#ffffff', larg = 1024, alt = 160, fonte = 800 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = larg; cv.height = alt;
  const cx = cv.getContext('2d');
  cx.fillStyle = fundo; cx.fillRect(0, 0, larg, alt);
  cx.fillStyle = cor; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  const n = linhas.length;
  linhas.forEach((l, i) => {
    const tam = typeof l === 'string' ? alt / n * 0.62 : l.tam;
    cx.font = `${fonte} ${tam}px Nunito, system-ui, sans-serif`;
    cx.fillText(typeof l === 'string' ? l : l.t, larg / 2, (alt / n) * (i + 0.5));
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
