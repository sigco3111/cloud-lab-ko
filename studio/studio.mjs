// 클라우드 랩 스튜디오 — 엔진 위의 편집 환경.
import { createCloudRenderer, clouds, lighting, defaults } from '../engine/index.mjs';
import { Camera, duration } from '../examples/camera.mjs';
import { experiences, recipe } from '../examples/experiences.mjs';
import { initialState, sceneOptions, encodeHash, decodeHash } from './state.mjs';
import { makeSheets, toast } from './ui.mjs';
import { initPanels } from './panels.mjs';
import { makeCapture } from './capture.mjs';
import { makeInspect } from './inspect.mjs';
import { makeInput } from './input.mjs';
import { pathView } from './path.mjs';

const $ = (s) => document.querySelector(s);
const canvas = $('#sky');
const status = $('#status');

const initial = decodeHash(location.hash);
const state = Object.assign(initialState(), initial.state ?? {});
const rig = new Camera(state.cloud, innerWidth / innerHeight);
if (initial.view) {
  rig.view = initial.view;
  rig.pristine = false;
}

const path = { keys: [], dur: 30, loop: true, playing: false, t: 0 };

const ctx = {
  canvas, state, rig, path, initial,
  mode: 'orbit',
  paused: false,
  time: 0,
  flights: Object.entries(experiences).map(([id, e]) => ({ id, name: e.name, cloud: e.cloud })),
  freshState: initialState,
  sceneOptions: () => sceneOptions(state),
  currentView: () => rig.view,
  lightAngles: () => lighting[state.lighting],
  encodeState: () => encodeHash(state, rig.view, path.keys, path.dur, path.loop),
};

const sheets = makeSheets({
  cloud: { panel: $('#cloudPanel'), button: $('#cloudBtn') },
  light: { panel: $('#lightPanel'), button: $('#lightBtn') },
  motion: { panel: $('#motionPanel'), button: $('#motionBtn') },
  inspect: { panel: $('#inspectPanel'), button: $('#inspectBtn') },
  adjust: { panel: $('#adjustPanel'), button: $('#adjustBtn') },
  path: { panel: $('#pathPanel'), button: $('#pathBtn') },
});
ctx.sheets = sheets;

let skipAccum = false;
ctx.redraw = () => render();
ctx.renderOnce = (opts) => engine.draw(sceneOptions(state), viewForFrame(), ctx.time, opts);

ctx.refresh = () => {
  $('#cloudBtn strong').textContent = clouds[state.cloud]?.name ?? state.cloud;
  $('#lightBtn strong').textContent = lighting[state.lighting]?.name ?? state.lighting;
  $('#seedInput').value = state.seed;
  for (const rows of [ctx.volumeRows, ctx.lightRows, ctx.cameraRows, ctx.motionRows]) {
    if (rows) for (const [k, row] of Object.entries(rows)) {
      row.sync(k === 'fov' ? (state.fov ?? rig.view.fov) : state[k]);
    }
  }
  if (inspect) inspect.updateHeader(rigLastLobes);
  clearTimeout(ctx.refresh.t);
  ctx.refresh.t = setTimeout(() => history.replaceState(null, '', ctx.encodeState()), 400);
  render();
};

ctx.setMode = (mode) => {
  ctx.mode = mode;
  $('#modeOrbit').setAttribute('aria-pressed', String(mode === 'orbit'));
  $('#modeSun').setAttribute('aria-pressed', String(mode === 'sun'));
  $('#modeFly').setAttribute('aria-pressed', String(mode === 'fly' || mode === 'path'));
  if (mode === 'fly' && !rig.guided) rig.setMode('fly', rig.route);
  if (mode === 'orbit') rig.setMode('orbit');
  $('#timeline').max = mode === 'path' ? path.dur : duration;
  render();
};

ctx.stopPath = () => {
  if (!path.playing) return;
  path.playing = false;
  ctx.updatePlayPathBtn?.();
};

ctx.startFlight = (id) => {
  const r = recipe(id);
  Object.assign(state, {
    cloud: r.cloud, lighting: r.lighting, wind: r.wind, shear: r.shear,
    lift: r.lift, swirl: r.swirl, exposure: r.exposure ?? state.exposure,
    bearing: null, elevation: null, fov: null,
  });
  rig.reset(r.cloud, innerWidth / innerHeight);
  rig.setMode('fly', id);
  ctx.time = 0;
  ctx.setPaused(false);
  ctx.setMode('fly');
  sheets.open('motion');
  ctx.refresh();
  toast(`${experiences[id].name} 비행을 시작합니다`);
};

ctx.seekTimeline = (v) => {
  if (ctx.mode === 'path') {
    path.t = v;
  } else {
    if (ctx.mode !== 'fly') ctx.setMode('fly');
    rig.guided = true;
    rig.pristine = false;
    ctx.time = v / state.pace;
    rig.seek(v);
  }
  skipAccum = true;
  render();
};

ctx.setPaused = (p) => {
  ctx.paused = p;
  $('#pauseBtn').classList.toggle('is-paused', p);
  $('#pauseBtn').setAttribute('aria-label', p ? '재생' : '일시정지');
  render();
};

ctx.resetCamera = () => {
  path.playing = false;
  ctx.updatePlayPathBtn?.();
  state.fov = null;
  rig.reset(state.cloud, innerWidth / innerHeight);
  ctx.setMode('orbit');
  ctx.refresh();
};

ctx.step = (dir) => {
  if (sheets.current() === 'inspect') {
    const ids = passesIds;
    const i = (ids.indexOf(state.pass) + dir + ids.length) % ids.length;
    inspect.setPass(ids[i]);
  } else {
    const ids = Object.keys(clouds);
    const i = (ids.indexOf(state.cloud) + dir + ids.length) % ids.length;
    state.cloud = ids[i];
    state.fov = null;
    rig.reset(ids[i], innerWidth / innerHeight);
    ctx.setMode('orbit');
    ctx.refresh();
  }
};

ctx.toggleFullscreen = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => toast('전체화면을 사용할 수 없습니다'));
};

$('#pauseBtn').addEventListener('click', () => ctx.setPaused(!ctx.paused));
$('#resetBtn').addEventListener('click', () => ctx.resetCamera());
$('#fullBtn').addEventListener('click', () => ctx.toggleFullscreen());
$('#modeOrbit').addEventListener('click', () => { ctx.stopPath(); rig.guided = false; ctx.setMode('orbit'); });
$('#modeSun').addEventListener('click', () => { ctx.stopPath(); rig.guided = false; ctx.setMode('sun'); rig.setMode('orbit'); });
$('#modeFly').addEventListener('click', () => {
  ctx.stopPath();
  if (ctx.mode === 'fly') { rig.setMode('fly', rig.route); ctx.time = 0; }
  ctx.setPaused(false);
  ctx.setMode('fly');
});
$('#pngBtn').addEventListener('click', () => ctx.savePNG());

let engine, inspect, input, rigLastLobes = 0;
const passesIds = [5, 1, 6, 2, 3, 4, 0];

function viewForFrame() {
  const v = rig.view;
  if (state.fov !== null && ctx.mode !== 'fly' && ctx.mode !== 'path') return { ...v, fov: state.fov };
  return v;
}

function render() {
  if (ctx.suspendRender) return; // 오프라인 프레임 렌더링 등 검증용
  engine.draw(sceneOptions(state), viewForFrame(), ctx.time, {
    quality: ctx.paused ? 2 : 0,
    accumulate: !skipAccum,
  });
  skipAccum = false;
}

// ?res=0.5 처럼 해상도 배율을 강제할 수 있다(저사양 기기·검증용).
const RES_OVERRIDE = parseFloat(new URLSearchParams(location.search).get('res')) || null;
function resize() {
  const scale = RES_OVERRIDE ?? Math.min(devicePixelRatio || 1, Math.sqrt(1e6 / (innerWidth * innerHeight)));
  canvas.width = Math.max(1, Math.round(innerWidth * scale));
  canvas.height = Math.max(1, Math.round(innerHeight * scale));
  rig.resize(innerWidth / innerHeight);
  render();
}
ctx.resize = resize;

try {
  engine = await createCloudRenderer(canvas);
  ctx.engine = engine;
  const capture = makeCapture(ctx);
  Object.assign(ctx, capture);
  inspect = makeInspect(ctx);
  ctx.setPass = inspect.setPass;
  initPanels(ctx);
  input = makeInput(ctx);
  sheets.open(null);

  let last, lastPlot = 0;
  function tick(now) {
    const dt = Math.min(0.1, (now - (last ?? now)) / 1000);
    last = now;
    input.keys.size && rig.tick(dt, input.keys, false);
    if (!ctx.paused) {
      ctx.time += dt;
      if (ctx.mode === 'fly' && rig.guided) {
        rig.seek(rig.elapsed + dt * state.pace);
      } else if (ctx.mode === 'path' && path.playing) {
        path.t += dt * state.pace;
        if (!path.loop && path.t >= path.dur) {
          path.t = path.dur;
          path.playing = false;
          ctx.updatePlayPathBtn();
        }
        rig.view = pathView(path.keys, path.dur, path.t, path.loop);
      }
    }
    // 타임라인 표시
    const guided = ctx.mode === 'fly' && rig.guided;
    if (guided || ctx.mode === 'path') {
      const t = guided ? rig.elapsed % duration : path.t;
      $('#timeline').value = t;
      $('#timeOut').textContent = t.toFixed(1) + '초';
    }
    render();
    if (sheets.current() === 'inspect' && now - lastPlot > 400) {
      lastPlot = now;
      inspect.drawPlot();
      const prof = engine.profile();
      if (prof) rigLastLobes = prof.lobes.length / 7;
    }
    requestAnimationFrame(tick);
  }

  resize();
  addEventListener('resize', resize);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) ctx.setPaused(true);
  if (initial.view || initial.state?.cloud) ctx.refresh();
  status.classList.add('gone');
  ctx.wake?.();
  window.__studio = { ctx, ready: true };
  requestAnimationFrame(tick);
} catch (error) {
  status.textContent = error.message;
  window.__studio = { ready: false, error: String(error) };
}
