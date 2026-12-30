import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handler } from './build/handler.js';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.join(dirname, 'build', 'client');
const landingPrefix = '/landing/';
const landingCacheControl = 'public, max-age=604800, stale-while-revalidate=86400';

const mimeTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8'
};

function safeLandingPath(pathname) {
  const decoded = decodeURIComponent(pathname);
  if (!decoded.startsWith(landingPrefix) || decoded.includes('\0')) return null;

  const relative = decoded.slice(1);
  const absolute = path.normalize(path.join(clientDir, relative));
  if (
    !absolute.startsWith(path.join(clientDir, 'landing') + path.sep) &&
    absolute !== path.join(clientDir, 'landing')
  ) {
    return null;
  }

  return absolute;
}

function serveLanding(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;

  const url = new URL(req.url ?? '/', 'http://localhost');
  const filePath = safeLandingPath(url.pathname);
  if (!filePath) return false;

  let stats;
  try {
    stats = fs.statSync(filePath);
  } catch {
    return false;
  }

  if (!stats.isFile()) return false;

  const ext = path.extname(filePath).toLowerCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', mimeTypes[ext] ?? 'application/octet-stream');
  res.setHeader('Content-Length', String(stats.size));
  res.setHeader('Cache-Control', landingCacheControl);
  res.setHeader('ETag', `"${stats.size.toString(16)}-${Math.trunc(stats.mtimeMs).toString(16)}"`);

  if (req.method === 'HEAD') {
    res.end();
    return true;
  }

  fs.createReadStream(filePath).pipe(res);
  return true;
}

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

http
  .createServer((req, res) => {
    if (serveLanding(req, res)) return;

    handler(req, res);
  })
  .listen(port, host);
