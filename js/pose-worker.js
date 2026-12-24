// Pose and finger detection off the main thread, so the 3D scene never waits for it.
// Fingers are too small in a whole-body picture, so each wrist gets its own enlarged cut-out, one hand per frame. The body is sent first: it never waits for the fingers.
import { FilesetResolver, PoseLandmarker, HandLandmarker } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm', HOST = 'https://storage.googleapis.com/mediapipe-models/';
const POSE = (k) => `${HOST}pose_landmarker/pose_landmarker_${k}/float16/1/pose_landmarker_${k}.task`, HAND = HOST + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let files, model, lm, hands = null, delegate = 'GPU', turn = 0;

// The wasm loader hands over its factory once per import, and imports are cached: every model needs its own address.
let nth = 0; const fresh = () => ({ ...files, wasmLoaderPath: files.wasmLoaderPath + '?' + nth++ });
const create = () => PoseLandmarker.createFromOptions(fresh(), {
  baseOptions: { modelAssetBuffer: model.slice(), delegate },
  runningMode: 'VIDEO', numPoses: 1,
  minPoseDetectionConfidence: 0.55, minPosePresenceConfidence: 0.55, minTrackingConfidence: 0.5,
});
async function download(url, size, tell) {
  const res = await fetch(url); if (!res.ok) throw new Error('model ' + res.status);
  const total = +res.headers.get('content-length') || size, parts = []; let got = 0;
  for (const r = res.body.getReader(); ;) { const { done, value } = await r.read(); if (done) break; parts.push(value); got += value.length; tell?.(Math.min(1, got / total)); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
async function init() {
  model = await download(POSE('full'), 9398198, (progress) => postMessage({ progress }));
  files = await FilesetResolver.forVisionTasks(WASM, true);
  try { lm = await create(); } catch { delegate = 'CPU'; lm = await create(); }
  try { lm.detectForVideo(new OffscreenCanvas(640, 480).transferToImageBitmap(), 1); } catch { /* warm-up only */ }
  postMessage({ ready: true, delegate });
  try { // fingers come second: the game already works without them
    const buf = await download(HAND, 7819105), make = (del) => HandLandmarker.createFromOptions(fresh(), { baseOptions: { modelAssetBuffer: buf.slice(), delegate: del }, runningMode: 'IMAGE', numHands: 1, minHandDetectionConfidence: 0.45, minHandPresenceConfidence: 0.45 });
    let h; try { h = await make(delegate); } catch { h = await make('CPU'); } hands = h; postMessage({ fingers: true });
  } catch (e) { postMessage({ fingers: false, why: String(e?.message || e) }); }
}
init().catch((e) => postMessage({ error: String(e?.message || e) }));

const cut = new OffscreenCanvas(224, 224), cx = cut.getContext('2d', { willReadFrequently: false });
function fingers(frame, p) { // p: pose landmarks, 0..1 in the picture. A raised hand is read nearly every time, two raised hands in turn.
  const W = frame.width, H = frame.height, up = (i) => (p[i].visibility ?? 1) > 0.35 && p[i].y < p[i - 2].y + 0.02, l = up(15), left = l !== up(16) && ++turn % 6 ? l : turn++ % 2 === 0, w = p[left ? 15 : 16], e = p[left ? 13 : 14]; if ((w.visibility ?? 1) < 0.35) return null;
  const sh = Math.hypot((p[11].x - p[12].x) * W, (p[11].y - p[12].y) * H), r = Math.max(28, sh * 0.62), x = w.x * W + (w.x - e.x) * W * 0.28, y = w.y * H + (w.y - e.y) * H * 0.28; if (x < -r * 0.4 || y < -r * 0.4 || x > W + r * 0.4 || y > H + r * 0.4) return null; // the hand is a little past the wrist
  cx.fillStyle = '#777'; cx.fillRect(0, 0, 224, 224); cx.drawImage(frame, x - r, y - r, r * 2, r * 2, 0, 0, 224, 224); return { side: left ? 'L' : 'R', points: hands.detect(cut).landmarks[0] ?? null, box: [(x - r) / W, (y - r) / H, (2 * r) / W, (2 * r) / H] }; // box: where the cut-out sits in the picture
}
let last = 1, slow = 0, seen = 0, light = false;
// The full model places wrists better. A machine that needs too long for it gets the light one while playing on.
async function pace(ms) { slow += (ms - slow) * 0.08; if (light || ++seen < 40 || slow < 38) return; light = true; try { model = await download(POSE('lite'), 5777746); const next = await create(), old = lm; lm = next; old.close(); } catch { /* keep the full one */ } }
onmessage = async ({ data: { frame, t, signs } }) => {
  if (!lm) { frame.close(); return postMessage({ people: [], t, done: true }); }
  let people = [], hand = null;
  try {
    last = Math.max(last + 1, t);
    const t0 = performance.now(); people = lm.detectForVideo(frame, last).landmarks; postMessage({ people, t }); if (people[0]) pace(performance.now() - t0); if (signs && hands && people[0]) try { hand = fingers(frame, people[0]); } catch (e) { hands = null; postMessage({ fingers: false, why: String(e?.message || e) }); }
  } catch (e) {
    if (delegate === 'GPU') { delegate = 'CPU'; lm = null; try { lm = await create(); } catch (x) { postMessage({ error: String(x) }); } }
    else postMessage({ error: String(e?.message || e) });
  }
  frame.close();
  postMessage({ hand, t, done: true });
};
