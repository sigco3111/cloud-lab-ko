// 스튜디오 상태와 URL 해시 공유.
import { defaults } from '../engine/index.mjs';

// 슬라이더 정의: [키, 라벨, 최소, 최대, 스텝, 단위]
export const SLIDERS = {
  volume: [
    ['density', '밀도', 0.15, 2.5, 0.01],
    ['erosion', '침식', 0.25, 2.2, 0.01],
  ],
  light: [
    ['bearing', '방위각 °', -180, 180, 0.1],
    ['elevation', '고도 °', -35, 89, 0.1],
    ['scattering', '산란', 0.12, 2, 0.01],
    ['rays', '빛줄기', 0, 3, 0.01],
    ['haze', '연무', 0, 2.5, 0.01],
  ],
  camera: [
    ['exposure', '노출 EV', -2.5, 2.5, 0.01],
    ['fov', '시야각 °', 22, 96, 0.1],
  ],
  motion: [
    ['pace', '비행 ×', 0.25, 6, 0.05],
    ['wind', '구름 ×', 0, 24, 0.05],
    ['shear', '전단', -2, 2, 0.01],
    ['lift', '상승 기류', 0, 2, 0.01],
    ['swirl', '소용돌이', 0, 2, 0.01],
  ],
};

export function initialState() {
  return {
    cloud: defaults.cloud,
    lighting: defaults.lighting,
    seed: defaults.seed,
    density: defaults.density,
    erosion: defaults.erosion,
    wind: defaults.wind,
    scattering: defaults.scattering,
    rays: defaults.rays,
    exposure: defaults.exposure,
    haze: defaults.haze,
    shear: defaults.shear,
    lift: defaults.lift,
    swirl: defaults.swirl,
    bearing: null,   // null이면 조명 프리셋의 각도 사용
    elevation: null,
    fov: null,       // null이면 구름 프리셋의 시야각
    pace: 1,         // 비행 속도 배율(엔진 파라미터 아님)
    pass: 0,
    reveal: 1,
    slice: 0,
    assembly: 1,
  };
}

// draw()에 넘길 장면 옵션을 만든다.
export function sceneOptions(s, light) {
  const o = {
    cloud: s.cloud, lighting: s.lighting, seed: s.seed,
    density: s.density, erosion: s.erosion, wind: s.wind,
    scattering: s.scattering, rays: s.rays, exposure: s.exposure, haze: s.haze,
    shear: s.shear, lift: s.lift, swirl: s.swirl,
    pass: s.pass, reveal: s.reveal, slice: s.slice, assembly: s.assembly,
  };
  if (s.bearing !== null) o.bearing = s.bearing;
  if (s.elevation !== null) o.elevation = s.elevation;
  return o;
}

const NUM_KEYS = ['density', 'erosion', 'wind', 'scattering', 'rays', 'exposure', 'haze', 'shear', 'lift', 'swirl', 'bearing', 'elevation', 'fov', 'pace', 'pass', 'reveal', 'slice', 'assembly'];
const SHORT = { density: 'd', erosion: 'e', wind: 'w', scattering: 'sc', rays: 'ry', exposure: 'ev', haze: 'hz', shear: 'sh', lift: 'lf', swirl: 'sw', bearing: 'az', elevation: 'el', fov: 'fv', pace: 'pc', pass: 'ps', reveal: 'rv', slice: 'sl', assembly: 'as' };
const UNSHORT = Object.fromEntries(Object.entries(SHORT).map(([k, v]) => [v, k]));
const round = (x) => Math.round(x * 1000) / 1000;

// 현재 상태를 URL 해시로 인코딩한다.
export function encodeHash(s, view, keys, pathDur, pathLoop) {
  const q = new URLSearchParams();
  if (s.cloud !== defaults.cloud) q.set('c', s.cloud);
  if (s.lighting !== defaults.lighting) q.set('l', s.lighting);
  if (s.seed !== defaults.seed) q.set('s', s.seed);
  for (const k of NUM_KEYS) {
    const def = k === 'pace' ? 1 : (k === 'pass' || k === 'slice' ? 0 : (k === 'reveal' || k === 'assembly' ? 1 : (k === 'bearing' || k === 'elevation' || k === 'fov') ? null : defaults[k]));
    if (s[k] !== null && s[k] !== def && s[k] !== undefined) q.set(SHORT[k], round(s[k]));
  }
  if (view) q.set('cam', [...view.position.map((v) => round(v)), round(view.yaw, 4), round(view.pitch, 4), round(view.fov, 2)].join(','));
  if (keys && keys.length) {
    q.set('keys', btoa(JSON.stringify(keys.map((k) => [k.p.map((v) => round(v)), round(k.yaw, 4), round(k.pitch, 4), round(k.fov, 2)].flat()))));
    q.set('pd', pathDur);
    if (!pathLoop) q.set('pl', '0');
  }
  return '#' + q.toString();
}

export function decodeHash(hash) {
  const out = { state: {}, view: null, keys: null, pathDur: 30, pathLoop: true };
  if (!hash || hash.length < 2) return out;
  const q = new URLSearchParams(hash.slice(1));
  if (q.has('c')) out.state.cloud = q.get('c');
  if (q.has('l')) out.state.lighting = q.get('l');
  if (q.has('s')) out.state.seed = Math.abs(parseInt(q.get('s'), 10) || 0) >>> 0;
  for (const [short, v] of q.entries()) {
    const k = UNSHORT[short];
    if (k && NUM_KEYS.includes(k)) out.state[k] = parseFloat(v);
  }
  if (q.has('cam')) {
    const v = q.get('cam').split(',').map(parseFloat);
    if (v.length === 6 && v.every(Number.isFinite)) {
      out.view = { position: v.slice(0, 3), yaw: v[3], pitch: v[4], fov: v[5] };
    }
  }
  if (q.has('keys')) {
    try { out.keys = JSON.parse(atob(q.get('keys'))); } catch { out.keys = null; }
  }
  if (q.has('pd')) out.pathDur = Math.min(120, Math.max(5, parseFloat(q.get('pd')) || 30));
  if (q.get('pl') === '0') out.pathLoop = false;
  return out;
}
