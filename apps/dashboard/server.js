import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { handler } from './build/handler.js';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.join(dirname, 'build', 'client');
const landingPrefix = '/landing/';
const landingCacheControl = 'public, max-age=604800, stale-while-revalidate=86400';
const eastRiverFaviconPath = path.join(clientDir, 'landing', 'east-river', 'favicon.ico');
const eastRiverHosts = new Set(['eastriver.wdcep.com', 'www.eastriver.wdcep.com']);
const eastRiverSiteNames = new Set(['east-river', 'sankofa-futures']);
const compressibleType = /^(text\/|application\/(javascript|json|xml|manifest\+json)|image\/svg\+xml)/;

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

function negotiateEncoding(header) {
  const accept = String(header || '');
  if (/(^|,|\s)br(;|,|$)/.test(accept)) return 'br';
  if (/(^|,|\s)gzip(;|,|$)/.test(accept)) return 'gzip';

  return null;
}

function compressBuffer(encoding, buffer) {
  if (encoding === 'br') {
    return zlib.brotliCompressSync(buffer, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 }
    });
  }

  return zlib.gzipSync(buffer);
}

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

function hostnameFromHostHeader(header) {
  const host = String(header || '')
    .trim()
    .toLowerCase();
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end === -1 ? host : host.slice(1, end);
  }

  return host.split(':')[0];
}

function cookieValue(header, name) {
  const parts = String(header || '').split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${name}=`)) continue;

    try {
      return decodeURIComponent(trimmed.slice(name.length + 1));
    } catch {
      return '';
    }
  }

  return '';
}

function isEastRiverFaviconRequest(req, url) {
  if (url.pathname !== '/favicon.ico') return false;
  if (process.env.PUBLIC_IS_SELFHOSTED === 'true') return true;

  const hostname = hostnameFromHostHeader(req.headers.host);
  if (eastRiverHosts.has(hostname)) return true;

  const subdomain = hostname.split('.')[0];
  if (eastRiverSiteNames.has(subdomain)) return true;

  const requestedOrg = url.searchParams.get('org') || cookieValue(req.headers.cookie, '_orgSiteName');
  return eastRiverSiteNames.has(requestedOrg);
}

function serveEastRiverFavicon(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;

  const url = new URL(req.url ?? '/', 'http://localhost');
  if (!isEastRiverFaviconRequest(req, url)) return false;

  let stats;
  try {
    stats = fs.statSync(eastRiverFaviconPath);
  } catch {
    return false;
  }

  if (!stats.isFile()) return false;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'image/x-icon');
  res.setHeader('Content-Length', String(stats.size));
  res.setHeader('Cache-Control', landingCacheControl);
  res.setHeader('ETag', `"${stats.size.toString(16)}-${Math.trunc(stats.mtimeMs).toString(16)}"`);

  if (req.method === 'HEAD') {
    res.end();
    return true;
  }

  fs.createReadStream(eastRiverFaviconPath).pipe(res);
  return true;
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

function withCompression(req, res, run) {
  const encoding = negotiateEncoding(req.headers['accept-encoding']);
  if (!encoding) {
    run(req, res);
    return;
  }

  const chunks = [];
  const originalWriteHead = res.writeHead.bind(res);
  const originalWrite = res.write.bind(res);
  const originalEnd = res.end.bind(res);
  let passthrough = false;
  let delayedHead = null;

  const remember = (chunk, enc) => {
    if (chunk == null || chunk === '') return;
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof enc === 'string' ? enc : 'utf8'));
  };

  const flushHead = () => {
    if (!delayedHead || res.headersSent) return;

    const [statusCode, statusMessage, headers] = delayedHead;
    delayedHead = null;
    if (headers) originalWriteHead(statusCode, statusMessage, headers);
    else if (statusMessage) originalWriteHead(statusCode, statusMessage);
    else originalWriteHead(statusCode);
  };

  const releasePassthrough = () => {
    passthrough = true;
    res.writeHead = originalWriteHead;
    res.write = originalWrite;
    res.end = originalEnd;
    flushHead();
    for (const buffered of chunks) originalWrite(buffered);
    chunks.length = 0;
  };

  res.writeHead = (statusCode, statusMessage, headers) => {
    if (typeof statusMessage === 'object' && statusMessage !== null) {
      headers = statusMessage;
      statusMessage = undefined;
    }

    res.statusCode = statusCode;
    if (typeof statusMessage === 'string') res.statusMessage = statusMessage;
    if (headers) {
      for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
    }

    delayedHead = [statusCode, statusMessage, headers];
    return res;
  };

  res.write = (chunk, enc, cb) => {
    if (passthrough) return originalWrite(chunk, enc, cb);

    const type = String(res.getHeader('content-type') || '');
    if (res.getHeader('content-encoding') || (type && !compressibleType.test(type))) {
      releasePassthrough();
      return originalWrite(chunk, enc, cb);
    }

    remember(chunk, enc);
    if (typeof enc === 'function') enc();
    else if (typeof cb === 'function') cb();
    return true;
  };

  res.end = (chunk, enc, cb) => {
    if (passthrough) return originalEnd(chunk, enc, cb);

    remember(chunk, typeof enc === 'string' ? enc : undefined);
    const body = Buffer.concat(chunks);
    const type = String(res.getHeader('content-type') || '');
    const canCompress =
      !res.getHeader('content-encoding') &&
      body.length > 0 &&
      compressibleType.test(type) &&
      res.statusCode !== 204 &&
      res.statusCode !== 304;

    res.writeHead = originalWriteHead;
    res.write = originalWrite;
    res.end = originalEnd;

    let payload = body;
    if (canCompress) {
      const compressed = compressBuffer(encoding, body);
      if (compressed.length < body.length) {
        payload = compressed;
        res.setHeader('Content-Encoding', encoding);
        const vary = res.getHeader('Vary');
        res.setHeader('Vary', vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding');
      }
    }

    res.removeHeader('Content-Length');
    res.setHeader('Content-Length', String(payload.length));
    flushHead();
    originalEnd(payload);

    if (typeof enc === 'function') enc();
    else if (typeof cb === 'function') cb();
    return res;
  };

  run(req, res);
}

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

http
  .createServer((req, res) => {
    if (serveEastRiverFavicon(req, res)) return;
    if (serveLanding(req, res)) return;

    withCompression(req, res, handler);
  })
  .listen(port, host);
