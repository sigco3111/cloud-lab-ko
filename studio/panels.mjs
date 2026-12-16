// 패널 배선: 구름/조명 선택, 움직임, 검사, 조정, 경로 편집, 녹화, PNG, 공유.
import { clouds, lighting } from '../engine/index.mjs';
import { passes } from '../examples/experiences.mjs';
import { SLIDERS } from './state.mjs';
import { buildSliders, toast } from './ui.mjs';
import { pathView, unwrapYaws, unpackKeys } from './path.mjs';

const $ = (s) => document.querySelector(s);

export function initPanels(ctx) {
  // ctx: {state, rig, sheets, refresh, seekTimeline, setMode, startFlight, savePNG,
  //       recordClip, copyLink, redraw, engine, canvas, path (편집 상태 객체)}
  const { state, rig, sheets } = ctx;

  // ── 구름/조명 선택 ─────────────────────────────
  const cloudList = $('#cloudList');
  for (const [id, c] of Object.entries(clouds)) {
    const b = document.createElement('button');
    b.innerHTML = `<img class="thumb" src="../assets/thumbs/${id}.webp" alt="" loading="lazy"><span class="cap"><b>${c.name}</b><small>${id}</small></span>`;
    b.addEventListener('click', () => {
      state.cloud = id;
      state.fov = null;
      rig.reset(id, innerWidth / innerHeight);
      ctx.setMode('orbit');
      ctx.refresh();
      sheets.open(null);
    });
    cloudList.append(b);
  }
  const lightList = $('#lightList');
  for (const [id, l] of Object.entries(lighting)) {
    const b = document.createElement('button');
    b.innerHTML = `<span class="cap"><b>${l.name}</b><small>${id}</small></span>`;
    b.addEventListener('click', () => {
      state.lighting = id;
      state.bearing = null;
      state.elevation = null;
      ctx.refresh();
      sheets.open(null);
    });
    lightList.append(b);
  }

  // ── 시드 ─────────────────────────────────────
  $('#seedInput').addEventListener('change', (e) => {
    const v = parseInt(e.target.value, 10);
    if (Number.isFinite(v)) {
      state.seed = v >>> 0;
      ctx.refresh();
    } else e.target.value = state.seed;
  });
  const newSeed = () => {
    state.seed = (Math.random() * 4294967296) >>> 0;
    $('#seedInput').value = state.seed;
    ctx.refresh();
  };
  $('#newSeedBtn').addEventListener('click', newSeed);
  ctx.newSeed = newSeed;

  // ── 움직임 패널 ───────────────────────────────
  const flightList = $('#flightList');
  for (const f of ctx.flights) {
    const b = document.createElement('button');
    b.innerHTML = `<span class="cap"><b>${f.name}</b><small>${clouds[f.cloud]?.name ?? ''}</small></span>`;
    b.addEventListener('click', () => ctx.startFlight(f.id));
    flightList.append(b);
  }
  const timeline = $('#timeline');
  timeline.addEventListener('input', () => ctx.seekTimeline(parseFloat(timeline.value)));
  $('#rewindBtn').addEventListener('click', () => ctx.seekTimeline(0));
  ctx.motionRows = buildSliders($('#motionSliders'), SLIDERS.motion,
    (k) => state[k], (k, v) => { state[k] = v; ctx.refresh(); });

  $('#recordBtn').addEventListener('click', () => ctx.recordClip(12));

  // ── 검사 패널 ────────────────────────────────
  const passList = $('#passList');
  passes.forEach(([id, name, sub], i) => {
    const b = document.createElement('button');
    b.innerHTML = `<span>0${i + 1}</span>${name}`;
    b.addEventListener('click', () => ctx.setPass(id));
    passList.append(b);
  });
  ctx.passButtons = [...passList.children];

  // ── 조정 패널 ────────────────────────────────
  ctx.volumeRows = buildSliders($('#volumeSliders'), SLIDERS.volume,
    (k) => state[k], (k, v) => { state[k] = v; ctx.refresh(); });
  ctx.lightRows = buildSliders($('#lightSliders'), SLIDERS.light,
    (k) => state[k], (k, v) => { state[k] = v; ctx.refresh(); });
  ctx.cameraRows = buildSliders($('#cameraSliders'), SLIDERS.camera,
    (k) => (k === 'fov' ? (state.fov ?? rig.view.fov) : state[k]),
    (k, v) => {
      if (k === 'fov') { state.fov = v; rig.view.fov = v; rig.pristine = false; }
      else state[k] = v;
      ctx.refresh();
    });
  $('#adjustReset').addEventListener('click', () => {
    const keep = { cloud: state.cloud, lighting: state.lighting, seed: state.seed };
    Object.assign(state, ctx.freshState(), keep);
    rig.reset(state.cloud, innerWidth / innerHeight);
    ctx.setMode('orbit');
    ctx.refresh();
    toast('조정값을 기본값으로 되돌렸습니다');
  });
  $('#shareBtn').addEventListener('click', () => ctx.copyLink());

  // ── 경로 편집 ────────────────────────────────
  const path = ctx.path; // {keys, dur, loop, playing, t}
  const keysUl = $('#pathKeys');
  const durRange = $('#pathDur'), durNum = $('#pathDurNum');
  const syncDur = (v) => { path.dur = v; durRange.value = v; durNum.value = v; ctx.refresh(); };
  durRange.addEventListener('input', () => syncDur(parseFloat(durRange.value)));
  durNum.addEventListener('change', () => syncDur(Math.min(120, Math.max(5, parseFloat(durNum.value) || 30))));
  const loopBtn = $('#pathLoop');
  loopBtn.addEventListener('click', () => {
    path.loop = !path.loop;
    loopBtn.textContent = path.loop ? '켜짐' : '꺼짐';
    loopBtn.setAttribute('aria-pressed', String(path.loop));
    ctx.refresh();
  });

  function keyTime(i) {
    const n = path.keys.length;
    return n < 2 ? 0 : (path.dur * i) / (path.loop ? n : n - 1);
  }
  function renderKeys() {
    keysUl.textContent = '';
    path.keys.forEach((k, i) => {
      const li = document.createElement('li');
      const label = document.createElement('span');
      label.className = 't';
      label.textContent = `키 ${i + 1} · ${keyTime(i).toFixed(1)}초 · 시야각 ${Math.round(k.fov)}°`;
      const mk = (text, title, fn) => {
        const b = document.createElement('button');
        b.className = 'ghost-btn';
        b.textContent = text;
        b.title = title;
        b.setAttribute('aria-label', title);
        b.addEventListener('click', fn);
        return b;
      };
      li.append(label,
        mk('보기', '이 키의 시점으로 이동', () => {
          path.playing = false;
          ctx.setMode('pathview');
          rig.view = { position: [...k.p], yaw: k.yaw, pitch: k.pitch, fov: k.fov };
          rig.pristine = false;
          ctx.updatePlayPathBtn();
          ctx.redraw();
        }),
        mk('↑', '앞으로', () => { if (i > 0) { [path.keys[i - 1], path.keys[i]] = [path.keys[i], path.keys[i - 1]]; renderKeys(); ctx.refresh(); } }),
        mk('↓', '뒤로', () => { if (i < path.keys.length - 1) { [path.keys[i + 1], path.keys[i]] = [path.keys[i], path.keys[i + 1]]; renderKeys(); ctx.refresh(); } }),
        mk('✕', '이 키 삭제', () => {
          path.keys.splice(i, 1);
          if (path.keys.length < 1) { path.playing = false; ctx.updatePlayPathBtn(); }
          renderKeys();
          ctx.refresh();
        }));
      keysUl.append(li);
    });
    $('#addKeyBtn').disabled = false;
  }
  ctx.renderKeys = renderKeys;

  $('#addKeyBtn').addEventListener('click', () => {
    const v = rig.view;
    path.keys.push({ p: [...v.position], yaw: v.yaw, pitch: v.pitch, fov: v.fov });
    unwrapYaws(path.keys);
    renderKeys();
    ctx.refresh();
    toast(`키 ${path.keys.length}개 저장됨`);
  });
  $('#playPathBtn').addEventListener('click', () => {
    if (path.keys.length < 2) { toast('키를 2개 이상 추가하세요'); return; }
    path.playing = !path.playing;
    if (path.playing) { path.t = 0; ctx.setMode('path'); }
    ctx.updatePlayPathBtn();
    ctx.redraw();
  });
  ctx.updatePlayPathBtn = () => {
    $('#playPathBtn').textContent = path.playing ? '경로 정지' : '경로 재생';
  };
  $('#clearPathBtn').addEventListener('click', () => {
    path.keys = [];
    path.playing = false;
    ctx.updatePlayPathBtn();
    renderKeys();
    ctx.refresh();
  });

  // URL에서 복원한 경로 반영
  if (ctx.initial.keys) {
    path.keys = unpackKeys(ctx.initial.keys);
    unwrapYaws(path.keys);
    syncDur(ctx.initial.pathDur);
    path.loop = ctx.initial.pathLoop;
    loopBtn.textContent = path.loop ? '켜짐' : '꺼짐';
    loopBtn.setAttribute('aria-pressed', String(path.loop));
    renderKeys();
  }

  // ── 필름/도움말 다이얼로그 ─────────────────────
  $('#helpBtn').addEventListener('click', () => $('#helpDialog').showModal());
  $('#filmBtn').addEventListener('click', () => {
    const dlg = $('#filmDialog');
    const video = dlg.querySelector('video');
    dlg.showModal();
    video.play().catch(() => {});
  });
  $('#filmDialog').addEventListener('close', () => $('#filmDialog video').pause());
}
