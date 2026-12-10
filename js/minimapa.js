// Minimapa 2D desenhado a partir da grade.
import { W, H, CELULA as C, niveis, salas, LISTA_NIVEIS } from './mapa.js';

// Um mundo só: as duas camadas aparecem juntas. Na imagem "de cima" vale o térreo e o piso
// de baixo aparece onde o térreo está vazio; na imagem "de baixo" (jogador embaixo) vale o
// piso de baixo e o térreo aparece onde embaixo não há nada.
const imagens = {};
function imagemDoNivel(n) {
  if (imagens[n]) return imagens[n];
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const cx = cv.getContext('2d');
  const img = cx.createImageData(W, H);
  const rgb = salas.map((s) => [parseInt(s.cor.slice(1, 3), 16), parseInt(s.cor.slice(3, 5), 16), parseInt(s.cor.slice(5, 7), 16)]);
  const ordem = n === 0 ? [0, -1] : [-1, 0];
  // vão da escada ou do ginásio: o piso que se vê está na outra camada
  const tem = (L, k) => L.sala[k] >= 0 && !L.vao[k] && !(L.sala[k] > 0 && salas[L.sala[k] - 1].tipo === 'vazio');
  for (let k = 0; k < W * H; k++) {
    const i = k % W, j = (k - i) / W;
    let L = niveis[ordem[0]];
    if (!tem(L, k)) L = niveis[ordem[1]];
    const v = L.sala[k], baixo = L.n !== n;   // camada de trás: um pouco mais escura
    let c;
    if (v < 0) c = [58, 72, 60];
    else if (v === 0) c = L.n === -1 ? [128, 182, 108] : [150, 205, 125];
    else c = rgb[v - 1];
    // bordas (paredes) escurecidas
    const parede = v > 0 && (L.eV[i + j * (W + 1)] === 1 || L.eV[i + 1 + j * (W + 1)] === 1 || L.eH[i + j * W] === 1 || L.eH[i + (j + 1) * W] === 1);
    const f = (parede ? 0.55 : 1) * (baixo && v >= 0 ? 0.8 : 1);
    img.data[k * 4] = c[0] * f; img.data[k * 4 + 1] = c[1] * f; img.data[k * 4 + 2] = c[2] * f; img.data[k * 4 + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  return (imagens[n] = cv);
}
LISTA_NIVEIS.forEach(imagemDoNivel);

export function desenharMinimapa(canvas, { nivel, jogador, yaw, rota, destino, guia, expandido }) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  if (canvas.width !== Math.round(cw * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
  const cx = canvas.getContext('2d');
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.clearRect(0, 0, cw, ch);
  // janela em metros
  let x0, z0, esc;
  if (expandido) {
    esc = Math.min(cw / (W * C), ch / (H * C));
    x0 = (W * C) / 2 - cw / esc / 2; z0 = (H * C) / 2 - ch / esc / 2;
  } else {
    esc = cw / 70; // 70 m de largura visível
    x0 = jogador.x - cw / esc / 2; z0 = jogador.z - ch / esc / 2;
  }
  canvas._vista = { x0, z0, esc };
  cx.imageSmoothingEnabled = false;
  cx.fillStyle = '#3A483C';
  cx.fillRect(0, 0, cw, ch);
  cx.drawImage(imagemDoNivel(nivel), (0 - x0) * esc, (0 - z0) * esc, W * C * esc, H * C * esc);
  const P = (x, z) => [(x - x0) * esc, (z - z0) * esc];

  // rota
  if (rota) {
    cx.lineWidth = expandido ? 3 : 3.5; cx.strokeStyle = '#FF6B1A'; cx.setLineDash([6, 5]); cx.lineCap = 'round';
    for (const t of rota.trechos) {
      cx.globalAlpha = t.nivel === nivel ? 1 : 0.6;
      cx.beginPath();
      t.pts.forEach((p, i) => { const [a, b] = P(p.x, p.z); i ? cx.lineTo(a, b) : cx.moveTo(a, b); });
      cx.stroke();
    }
    cx.setLineDash([]); cx.globalAlpha = 1;
  }
  if (destino) {
    const [a, b] = P(destino.x, destino.z);
    cx.fillStyle = '#E4572E'; cx.beginPath(); cx.arc(a, b - 9, 7, Math.PI, 0); cx.lineTo(a, b); cx.closePath(); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(a, b - 9, 2.8, 0, Math.PI * 2); cx.fill();
  }
  if (guia && guia.visivel) {
    const [a, b] = P(guia.x, guia.z);
    cx.fillStyle = '#FFD23F'; cx.strokeStyle = '#7a4a00'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.arc(a, b, 4.5, 0, Math.PI * 2); cx.fill(); cx.stroke();
  }
  // jogador (seta na direção da câmera)
  const [a, b] = P(jogador.x, jogador.z);
  cx.save(); cx.translate(a, b); cx.rotate(-jogador.rot + Math.PI);
  cx.fillStyle = '#1F3C88'; cx.strokeStyle = '#fff'; cx.lineWidth = 2;
  cx.beginPath(); cx.moveTo(0, -8); cx.lineTo(6, 6); cx.lineTo(0, 3); cx.lineTo(-6, 6); cx.closePath(); cx.fill(); cx.stroke();
  cx.restore();
  // norte
  if (!expandido) { cx.fillStyle = 'rgba(255,255,255,.9)'; cx.font = '800 11px Nunito, sans-serif'; cx.fillText('N', cw - 14, 14); }
}

/** converte toque no minimapa expandido para metros */
export function toqueParaMundo(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const v = canvas._vista; if (!v) return null;
  return { x: v.x0 + (clientX - r.left) / v.esc, z: v.z0 + (clientY - r.top) / v.esc };
}
