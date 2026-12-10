// Teclado, joystick na tela, arrastar para girar a câmera, pinça/roda para zoom e toque para andar.
export function criarControles(canvas, joyEl, { aoTocar, aoInteragir }) {
  const teclas = new Set();
  const estado = { yaw: 0, pitch: 0.95, dist: 15, pitchMin: 0.45, joy: { x: 0, y: 0 } };

  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea')) return;
    teclas.add(e.code);
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { aoInteragir?.(); e.preventDefault(); }
    if (e.code === 'KeyQ') estado.yaw += 0.35;
    if (e.code === 'KeyR') estado.yaw -= 0.35;
  });
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());

  // ---------- joystick ----------
  const knob = joyEl.querySelector('.joy-knob');
  let joyId = null, joyCentro = null;
  const RAIO = 48;
  joyEl.addEventListener('pointerdown', (e) => {
    joyId = e.pointerId; joyEl.setPointerCapture(e.pointerId);
    const r = joyEl.getBoundingClientRect();
    joyCentro = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    moverJoy(e);
  });
  joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) moverJoy(e); });
  const soltarJoy = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null; estado.joy.x = estado.joy.y = 0; knob.style.transform = 'translate(-50%, -50%)';
  };
  joyEl.addEventListener('pointerup', soltarJoy);
  joyEl.addEventListener('pointercancel', soltarJoy);
  function moverJoy(e) {
    let dx = e.clientX - joyCentro.x, dy = e.clientY - joyCentro.y;
    const d = Math.hypot(dx, dy);
    if (d > RAIO) { dx *= RAIO / d; dy *= RAIO / d; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    estado.joy.x = dx / RAIO; estado.joy.y = -dy / RAIO;
  }

  // ---------- câmera: arrastar, pinça, roda ----------
  const ponteiros = new Map();
  let arrasto = null, pinca = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ponteiros.size === 1) arrasto = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moveu: false };
    if (ponteiros.size === 2) {
      const [a, b] = [...ponteiros.values()];
      pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: estado.dist }; arrasto = null;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ponteiros.has(e.pointerId)) return;
    ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinca && ponteiros.size === 2) {
      const [a, b] = [...ponteiros.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      estado.dist = limitar(pinca.dist * (pinca.d / d), 7, 38);
      return;
    }
    if (arrasto) {
      const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
      if (Math.hypot(e.clientX - arrasto.x0, e.clientY - arrasto.y0) > 8) arrasto.moveu = true;
      if (arrasto.moveu) {
        estado.yaw -= dx * 0.006;
        estado.pitch = limitar(estado.pitch + dy * 0.004, estado.pitchMin, 1.35); // no ginásio dá para deitar mais e ver o teto
      }
      arrasto.x = e.clientX; arrasto.y = e.clientY;
    }
  });
  const soltar = (e) => {
    ponteiros.delete(e.pointerId);
    if (ponteiros.size < 2) pinca = null;
    if (arrasto && !arrasto.moveu && performance.now() - arrasto.t < 400 && e.type === 'pointerup') aoTocar?.(e.clientX, e.clientY);
    if (ponteiros.size === 0) arrasto = null;
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  canvas.addEventListener('wheel', (e) => { estado.dist = limitar(estado.dist * (1 + Math.sign(e.deltaY) * 0.1), 7, 38); e.preventDefault(); }, { passive: false });

  return {
    estado,
    /** eixo de movimento: x = direita, y = frente (−1..1) */
    eixo() {
      let x = estado.joy.x, y = estado.joy.y;
      if (teclas.has('KeyW') || teclas.has('ArrowUp')) y += 1;
      if (teclas.has('KeyS') || teclas.has('ArrowDown')) y -= 1;
      if (teclas.has('KeyD') || teclas.has('ArrowRight')) x += 1;
      if (teclas.has('KeyA') || teclas.has('ArrowLeft')) x -= 1;
      const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      return { x, y, m: Math.min(1, m), correr: teclas.has('ShiftLeft') || teclas.has('ShiftRight') };
    },
  };
}

const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
