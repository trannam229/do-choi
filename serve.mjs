// node serve.mjs          -> http://localhost:5180 (this computer)
// node serve.mjs --phone  -> https on your Wi-Fi, because phones only allow the camera over https
import http from 'node:http'; import https from 'node:https'; import { readFile, stat, mkdir, access } from 'node:fs/promises'; import { networkInterfaces, homedir } from 'node:os'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { mkdirSync } from 'node:fs'; import { players } from './api/_db.mjs';
const root = import.meta.dirname, phone = process.argv.includes('--phone'), port = +process.env.PORT || (phone ? 5444 : 5180);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const file = process.env.DB || path.join(root, 'data', 'dochoi.sqlite'); mkdirSync(path.dirname(file), { recursive: true });
const api = players({ url: 'file:' + file, secure: phone });
const handler = async (req, res) => {
  if (req.url.startsWith('/api/')) { // the same function runs on Vercel, where it is given a Request
    const r = await api(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, ...(!['GET', 'HEAD'].includes(req.method) && { body: req, duplex: 'half' }) })).catch(() => null);
    if (r) { res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text()); }
  }
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(root, p === '/' ? 'index.html' : p), rel = path.relative(root, file);
    if (rel !== 'index.html' && !/^((js|test)[\\/][\w-]+\.js|sfx[\\/][\w-]+\.mp3|img[\\/][\w-]+\.(png|jpg|webp)|models[\\/][\w-]+\.glb)$/.test(rel)) throw 0; // only the game is served, nothing else in this folder
    const { size, mtimeMs } = await stat(file), etag = `"${size}-${mtimeMs}"`, head = { 'content-type': TYPE[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache', etag };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); } // the browser asks each time, but only changed files travel again
    const body = await readFile(file); res.writeHead(200, head); res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
};
if (!phone) http.createServer(handler).listen(port, '127.0.0.1', () => console.log(`Mở http://localhost:${port}`));
else {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).map((i) => i.address), dir = path.join(homedir(), '.cache', 'quymon-cert'), key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  try { await access(cert); } catch { execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '90', '-keyout', key, '-out', cert, '-subj', '/CN=quymon', '-addext', `subjectAltName=${['DNS:localhost', ...ips.map((i) => 'IP:' + i)].join(',')}`], { stdio: 'ignore' }); }
  https.createServer({ key: await readFile(key), cert: await readFile(cert) }, handler).listen(port, '0.0.0.0', () => { for (const ip of ips) console.log(`Trên điện thoại cùng Wi-Fi: https://${ip}:${port}`); console.log('Trình duyệt sẽ cảnh báo chứng chỉ tự ký: chọn Nâng cao, rồi Tiếp tục.'); });
}
