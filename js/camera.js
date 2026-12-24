// Webcam in, landmarks out. Frames go only to the local worker.
export class Camera {
  constructor(onPeople) {
    this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true });
    this.on = false; this.busy = false; this.ready = false; this.error = null; this.progress = 0; this.onPeople = onPeople; this.last = 0; this.sent = 0; this.fresh = false; this.signs = false; this.fingers = null; this.onHand = null;
  }
  load() {
    if (this.worker) return;
    this.worker = new Worker(new URL('./pose-worker.js', import.meta.url), { type: 'module' });
    this.worker.onerror = (e) => { this.error = e.message || 'worker'; };
    this.worker.onmessage = ({ data }) => {
      if (data.progress) this.progress = data.progress;
      if (data.ready) { this.ready = true; this.delegate = data.delegate; }
      if (data.error) { this.error = data.error; this.busy = false; }
      if ('fingers' in data) { this.fingers = data.fingers; if (!data.fingers) console.warn('fingers', data.why); }
      if (data.people) { this.lag = performance.now() - data.t; this.onPeople(data.people, this.aspect, data.t / 1000); }
      if (data.hand) this.onHand?.(data.hand, data.t / 1000);
      if (data.done) { this.busy = false; this.cost = performance.now() - this.sent; if (this.fresh) this.grab(); }
    };
  }
  get aspect() { return (this.video.videoWidth || 4) / (this.video.videoHeight || 3); }
  async open() {
    this.load();
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'Insecure' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    this.video.srcObject = this.stream; await this.video.play(); this.on = true;
    if (this.video.requestVideoFrameCallback) { const next = () => { if (!this.on) return; this.fresh = true; if (!this.busy) this.grab(); this.video.requestVideoFrameCallback(next); }; this.video.requestVideoFrameCallback(next); }
  }
  close() { this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.on = false; }
  tick() { if (!this.video.requestVideoFrameCallback) { this.fresh = true; if (!this.busy) this.grab(); } } // older browsers: once per drawn frame
  // Every new picture goes out at once, one at a time; while one is being read the newer ones wait and only the last of them is taken. At most 30 a second.
  grab() {
    const now = performance.now(), wait = 30 - (now - this.last); if (!this.on || !this.ready || document.hidden || this.video.readyState < 2) return;
    if (wait > 0) { clearTimeout(this.later); this.later = setTimeout(() => { if (!this.busy && this.fresh) this.grab(); }, wait); return; }
    this.last = this.sent = now; this.busy = true; this.fresh = false;
    const w = Math.min(this.video.videoWidth || 640, this.signs ? 960 : 480), h = Math.round(w / this.aspect); // fingers need the bigger picture
    createImageBitmap(this.video, { resizeWidth: w, resizeHeight: h }).catch(() => createImageBitmap(this.video))
      .then((frame) => { this.worker.postMessage({ frame, t: now, signs: this.signs }, [frame]); }).catch(() => { this.busy = false; });
  }
}
