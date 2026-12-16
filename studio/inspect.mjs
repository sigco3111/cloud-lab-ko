// 검사 패널: 디버그 패스 전환과 profile() 트랜섹트 플롯.
import { clouds } from '../engine/index.mjs';
import { passes } from '../examples/experiences.mjs';
import { sliderRow } from './ui.mjs';

const $ = (s) => document.querySelector(s);

// 패스별 컨텍스트 슬라이더: passes 배열의 sliderKey에 대응.
const CONTEXT = {
  assembly: ['assembly', '조립', 0, 1, 0.001],
  slice: ['slice', '단면', 0, 1, 0.01],
  reveal: ['reveal', '비교', 0, 1, 0.01],
  bearing: ['bearing', '방위각 °', -180, 180, 0.1],
  scattering: ['scattering', '산란', 0.12, 2, 0.01],
};

export function makeInspect(ctx) {
  const plot = $('#profilePlot');
  const g = plot.getContext('2d');
  let contextRow = null;

  function setPass(id) {
    ctx.state.pass = id;
    const entry = passes.find((p) => p[0] === id);
    ctx.passButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(passes[i][0] === id)));
    $('#inspectTitle').textContent = `검사 · ${entry[1]}`;
    $('#inspectFormula').textContent = entry[3];
    // 컨텍스트 슬라이더 교체
    const holder = $('#inspectSlider');
    holder.textContent = '';
    const def = CONTEXT[entry[4]];
    if (def) {
      const [key] = def;
      contextRow = sliderRow(def,
        () => (key === 'bearing' ? (ctx.state.bearing ?? ctx.lightAngles().bearing) : ctx.state[key]),
        (v) => { ctx.state[key] = v; ctx.refresh(); });
      holder.append(contextRow);
    }
    ctx.refresh();
  }

  function updateHeader(lobeCount) {
    const name = clouds[ctx.state.cloud].name;
    $('#inspectMeta').textContent =
      `${name} / ${String(ctx.state.seed).padStart(4, '0')} · 프리미티브 ${lobeCount}개`;
  }

  // profile() 한 줄(256 샘플 × 4채널)을 꺾은선으로 그린다.
  function drawPlot() {
    const prof = ctx.engine.profile();
    if (!prof) return;
    updateHeader(prof.lobes.length / 7);
    const { values } = prof;
    const W = plot.width, H = plot.height;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#ffffff14';
    g.beginPath();
    for (let y = 1; y < 4; y++) { g.moveTo(0, (H * y) / 4); g.lineTo(W, (H * y) / 4); }
    g.stroke();
    const channels = [
      [0, '#8fd0ff', (b) => (b / 255 - 0.5) * 1.68 / 2 + 0.5], // 거리(km → 0~1 근사)
      [1, '#ffd27a', (b) => b / 255],   // 밀도
      [2, '#9dffa0', (b) => b / 255],   // 투과율
      [3, '#ff9dd0', (b) => b / 255],   // 빛 받은 밀도
    ];
    for (const [ch, color, fn] of channels) {
      g.strokeStyle = color;
      g.lineWidth = 1.4;
      g.beginPath();
      for (let i = 0; i < 256; i++) {
        const v = fn(values[i * 4 + ch]);
        const x = (i / 255) * W, y = H - 4 - v * (H - 8);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  }

  return { setPass, drawPlot, updateHeader };
}
