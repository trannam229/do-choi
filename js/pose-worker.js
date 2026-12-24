// Pose and finger detection off the main thread, so the 3D scene never waits for it.
// Fingers are too small in a whole-body picture, so each wrist gets its own enlarged cut-out, one hand per frame.
import { FilesetResolver, PoseLandmarker, HandLandmarker } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm', HOST = 'https://storage.googleapis.com/mediapipe-models/';
const POSE = HOST + 'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', HAND = HOST + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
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
  model = await download(POSE, 5777746, (progress) => postMessage({ progress }));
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
function fingers(frame, p) { // p: pose landmarks, 0..1 in the picture. Takes the left and right wrist in turn.
  const W = frame.width, H = frame.height, left = turn++ % 2 === 0, w = p[left ? 15 : 16], e = p[left ? 13 : 14]; if ((w.visibility ?? 1) < 0.35) return null;
  const sh = Math.hypot((p[11].x - p[12].x) * W, (p[11].y - p[12].y) * H), r = Math.max(28, sh * 0.62), x = w.x * W + (w.x - e.x) * W * 0.28, y = w.y * H + (w.y - e.y) * H * 0.28; if (x < -r * 0.4 || y < -r * 0.4 || x > W + r * 0.4 || y > H + r * 0.4) return null; // the hand is a little past the wrist
  cx.fillStyle = '#777'; cx.fillRect(0, 0, 224, 224); cx.drawImage(frame, x - r, y - r, r * 2, r * 2, 0, 0, 224, 224); return { side: left ? 'L' : 'R', points: hands.detect(cut).landmarks[0] ?? null, box: [(x - r) / W, (y - r) / H, (2 * r) / W, (2 * r) / H] }; // box: where the cut-out sits in the picture
}
let last = 1;
onmessage = async ({ data: { frame, t, signs } }) => {
  if (!lm) { frame.close(); return postMessage({ people: [], t }); }
  let people = [], hand = null;
  try {
    last = Math.max(last + 1, t);
    people = lm.detectForVideo(frame, last).landmarks; if (signs && hands && people[0]) try { hand = fingers(frame, people[0]); } catch (e) { hands = null; postMessage({ fingers: false, why: String(e?.message || e) }); }
  } catch (e) {
    if (delegate === 'GPU') { delegate = 'CPU'; lm = null; try { lm = await create(); } catch (x) { postMessage({ error: String(x) }); } }
    else postMessage({ error: String(e?.message || e) });
  }
  frame.close();
  postMessage({ people, hand, t });
};
