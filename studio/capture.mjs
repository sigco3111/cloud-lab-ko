// 4K PNG 저장, 12초 클립 녹화, 링크 복사.
import { toast } from './ui.mjs';

export function makeCapture(ctx) {
  const { engine, canvas } = ctx;

  async function savePNG() {
    const ratio = canvas.width / canvas.height;
    const keep = [canvas.width, canvas.height];
    try {
      canvas.width = 3840;
      canvas.height = Math.round(3840 / ratio);
      ctx.renderOnce({ quality: 2, accumulate: false });
      engine.still(ctx.sceneOptions(), ctx.currentView(), ctx.time, 8);
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      if (!blob) throw new Error('blob 없음');
      download(blob, `cloud-lab-${ctx.state.cloud}-${ctx.state.seed}.png`);
      toast('4K PNG를 저장했습니다');
    } catch (e) {
      toast('PNG 저장에 실패했습니다: ' + e.message);
    } finally {
      [canvas.width, canvas.height] = keep;
      ctx.resize();
    }
  }

  let recording = false;
  function recordClip(seconds) {
    if (recording) return;
    if (!('MediaRecorder' in window) || !canvas.captureStream) {
      toast('이 브라우저에서는 클립 녹화를 지원하지 않습니다');
      return;
    }
    const mime = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm']
      .find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) { toast('지원하는 영상 형식이 없습니다'); return; }
    recording = true;
    const btn = document.querySelector('#recordBtn');
    const stream = canvas.captureStream(60);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
    const chunks = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      recording = false;
      btn.disabled = false;
      btn.textContent = '⏺ 12초 클립 녹화';
      const ext = mime.includes('mp4') ? 'mp4' : 'webm';
      download(new Blob(chunks, { type: mime }), `cloud-lab-${ctx.state.cloud}-${ctx.state.seed}.${ext}`);
      toast('클립을 저장했습니다');
    };
    ctx.setPaused(false);
    btn.disabled = true;
    let left = seconds;
    btn.textContent = `⏺ 녹화 중… ${left}초`;
    const timer = setInterval(() => {
      left -= 1;
      if (left > 0) btn.textContent = `⏺ 녹화 중… ${left}초`;
    }, 1000);
    rec.start(250);
    setTimeout(() => { clearInterval(timer); rec.stop(); }, seconds * 1000);
  }

  async function copyLink() {
    const url = location.origin + location.pathname + ctx.encodeState();
    history.replaceState(null, '', ctx.encodeState());
    try {
      await navigator.clipboard.writeText(url);
      toast('링크를 복사했습니다');
    } catch {
      toast('주소창의 링크를 복사하세요');
    }
  }

  return { savePNG, recordClip, copyLink };
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
