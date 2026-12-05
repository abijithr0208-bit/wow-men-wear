import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { handleApiRequest, UPLOAD_DIR } from './app.mjs';
import { loadEnv, ROOT_DIR } from './store.mjs';

loadEnv();

const PORT = Number(process.env.API_PORT || process.env.PORT || 4000);
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname.startsWith('/api/')) {
    return handleApiRequest(req, res);
  }

  if (pathname.startsWith('/uploads/')) {
    const target = path.join(ROOT_DIR, 'public', pathname);
    if (target.startsWith(UPLOAD_DIR) && serveStaticFile(res, target)) return;
  }

  if (fs.existsSync(DIST_DIR)) {
    const candidate = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
    if (candidate.startsWith(DIST_DIR) && serveStaticFile(res, candidate)) return;
    if (serveStaticFile(res, path.join(DIST_DIR, 'index.html'))) return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ ok: true, service: 'wow-show-api' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Wow Show Server listening on port ${PORT}`);
});
