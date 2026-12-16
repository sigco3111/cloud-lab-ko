// 카메라 경로 편집: 시점 키프레임을 Catmull-Rom으로 부드럽게 잇는다.
// 키: {p:[x,y,z], yaw, pitch, fov}. yaw는 연속값(언랩)으로 저장해 긴 회전을 표현한다.
const TAU = Math.PI * 2;

export function unwrapYaws(keys) {
  for (let i = 1; i < keys.length; i++) {
    const prev = keys[i - 1].yaw;
    keys[i].yaw += TAU * Math.round((prev - keys[i].yaw) / TAU);
  }
  return keys;
}

// time(초) 위치의 카메라를 돌려준다. duration은 경로 전체 길이.
export function pathView(keys, duration, time, loop = true) {
  const n = keys.length;
  if (!n) return null;
  if (n === 1) {
    const k = keys[0];
    return { position: [...k.p], yaw: k.yaw, pitch: k.pitch, fov: k.fov };
  }
  const span = duration / (loop ? n : n - 1);
  let t = loop ? ((time % duration) + duration) % duration : Math.min(Math.max(time, 0), duration);
  const f = t / span;
  const i = Math.min(Math.floor(f), loop ? n - 1 : n - 2);
  const u = f - i;
  const at = (j) => keys[loop ? ((j % n) + n) % n : Math.min(Math.max(j, 0), n - 1)];
  const [k0, k1, k2, k3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const cr = (a, b, c, d) => b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  return {
    position: [0, 1, 2].map((axis) => cr(k0.p[axis], k1.p[axis], k2.p[axis], k3.p[axis])),
    yaw: cr(k0.yaw, k1.yaw, k2.yaw, k3.yaw),
    pitch: cr(k0.pitch, k1.pitch, k2.pitch, k3.pitch),
    fov: cr(k0.fov, k1.fov, k2.fov, k3.fov),
  };
}

const round = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;

// URL 해시용 직렬화: [x,y,z,yaw,pitch,fov] 배열들.
export function packKeys(keys) {
  return keys.map((k) => [round(k.p[0]), round(k.p[1]), round(k.p[2]), round(k.yaw, 4), round(k.pitch, 4), round(k.fov, 2)]);
}
export function unpackKeys(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((k) => Array.isArray(k) && k.length === 6 && k.every(Number.isFinite))
    .map((k) => ({ p: [k[0], k[1], k[2]], yaw: k[3], pitch: k[4], fov: Math.min(96, Math.max(22, k[5])) }));
}
