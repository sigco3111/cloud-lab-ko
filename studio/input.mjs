// 포인터(궤도/태양/비행 조종)와 키보드 단축키.
import { aim } from '../examples/camera.mjs';

export function makeInput(ctx) {
  const { canvas, rig } = ctx;
  const keys = new Set();
  const pointers = new Map();
  let pinch = 0;

  function dragSun(x, y) {
    const { bearing, elevation } = aim(rig.view, x / innerWidth, y / innerHeight, innerWidth / innerHeight);
    ctx.state.bearing = bearing;
    ctx.state.elevation = elevation;
    ctx.refresh();
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button });
    wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = (e.clientX - p.x) / innerHeight;
    const dy = (e.clientY - p.y) / innerHeight;
    const sunDrag = p.button === 2 || ctx.mode === 'sun';
    if (pointers.size === 2) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: p.button });
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) rig.fly((pinch - d) * 0.006 * rig.radius);
      pinch = d;
      ctx.redraw();
      return;
    }
    if (sunDrag) dragSun(e.clientX, e.clientY);
    else {
      if (ctx.mode === 'path') ctx.stopPath();
      rig.rotate(dx * 2.2, dy * 2.2);
      if (rig.mode === 'orbit') ctx.setMode('orbit');
    }
    p.x = e.clientX;
    p.y = e.clientY;
    ctx.redraw();
    wake();
  });
  const endPointer = (e) => { pointers.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (ctx.mode === 'path') ctx.stopPath();
    rig.fly(e.deltaY * 0.0016 * rig.radius);
    ctx.redraw();
    wake();
  }, { passive: false });

  // 컨트롤은 H 키나 더블탭으로만 숨긴다(자동 숨김 없음).
  function wake() {
    document.body.classList.remove('idle');
  }
  ctx.wake = wake;

  // 두 번 탭하면 컨트롤 토글(모바일)
  let lastTap = 0;
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') {
      const now = performance.now();
      if (now - lastTap < 320) document.body.classList.toggle('idle');
      lastTap = now;
    }
  });

  addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if ('wasdqe'.includes(k) || k === 'shift') {
      keys.add(k);
      if (ctx.mode === 'path') ctx.stopPath();
      e.preventDefault();
      return;
    }
    const actions = {
      ' ': () => ctx.setPaused(!ctx.paused),
      r: () => ctx.resetCamera(),
      n: () => ctx.newSeed(),
      m: () => ctx.sheets.toggle('motion'),
      i: () => ctx.sheets.toggle('inspect'),
      h: () => document.body.classList.toggle('idle'),
      f: () => ctx.toggleFullscreen(),
      p: () => ctx.savePNG(),
      arrowleft: () => ctx.step(-1),
      arrowright: () => ctx.step(1),
    };
    if (actions[k]) {
      e.preventDefault();
      actions[k]();
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  return { keys };
}
