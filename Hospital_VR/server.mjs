import http from 'node:http';
import { spawn } from 'node:child_process';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.on('uncaughtException', (err) => {
  console.error('[Server Warning] uncaughtException:', err?.message || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Server Warning] unhandledRejection:', reason);
});

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const portIndex = process.argv.indexOf('--port');
const port = Number(portIndex >= 0 ? process.argv[portIndex + 1] : (process.env.PORT || 3000));
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('PORT must be a number from 1 to 65535.');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg'
};

const server = http.createServer(async (req, res) => {
  req.on('error', () => {});
  res.on('error', () => {});

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': '*'
    });
    return res.end();
  }

  try {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname === '/api/tts') {
      const text = parsedUrl.searchParams.get('text') || '';
      const role = parsedUrl.searchParams.get('role') || 'Technologist';
      if (!text.trim()) {
        res.writeHead(400);
        return res.end('Missing text');
      }
      const langMap = { Receptionist: 'en-in', Doctor: 'en-gb', Patient: 'en-us', Technologist: 'en-in', System: 'en-in' };
      const lang = langMap[role] || 'en-in';
      const googleUrl = 'https://translate.google.com/translate_tts?ie=UTF-8&tl=' + encodeURIComponent(lang) + '&client=tw-ob&q=' + encodeURIComponent(text.slice(0, 190));
      try {
        const upstream = await fetch(googleUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!upstream.ok) throw new Error('Upstream failed');
        const ab = await upstream.arrayBuffer();
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=86400',
          'Access-Control-Allow-Origin': '*'
        });
        return res.end(Buffer.from(ab));
      } catch {
        res.writeHead(502);
        return res.end('TTS error');
      }
    }

    const p = path.resolve(root, '.' + pathname);
    if (p !== root && !p.startsWith(root + path.sep)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    let file = p;
    let fileStat;
    try {
      fileStat = await stat(file);
      if (fileStat.isDirectory()) {
        file = path.join(file, 'index.html');
        fileStat = await stat(file);
      }
    } catch {
      res.writeHead(404);
      return res.end('File not found');
    }

    const contentType = types[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const totalSize = fileStat.size;
    const baseHeaders = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Permissions-Policy': 'xr-spatial-tracking=(self)'
    };

    if (req.method === 'HEAD') {
      res.writeHead(200, { ...baseHeaders, 'Content-Length': totalSize });
      return res.end();
    }

    const range = req.headers.range;
    if (range && range.startsWith('bytes=')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : totalSize - 1;

      if (isNaN(start) || isNaN(end) || start > end || start >= totalSize) {
        res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
        return res.end();
      }

      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${totalSize}`,
        'Content-Length': end - start + 1
      });

      const stream = createReadStream(file, { start, end });
      stream.on('error', () => { try { res.destroy(); } catch {} });
      return stream.pipe(res);
    }

    res.writeHead(200, { ...baseHeaders, 'Content-Length': totalSize });
    const stream = createReadStream(file);
    stream.on('error', () => { try { res.destroy(); } catch {} });
    stream.pipe(res);
  } catch {
    try {
      if (!res.headersSent) res.writeHead(500);
      res.end('Server error');
    } catch {}
  }
});

server.on('clientError', (err, socket) => {
  try {
    socket.destroy();
  } catch {}
});

let retryPort = false;
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && process.argv.includes('--auto-port') && !retryPort) {
    retryPort = true;
    console.log('An older server is using this port. Opening this updated project on a free port.');
    server.listen(0, '0.0.0.0');
    return;
  }
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Close your previous server and try again.` : e.message);
  process.exit(1);
});

server.on('listening', () => {
  const activePort = server.address().port;
  console.log(`MRI Hospital ready: http://localhost:${activePort}\nKeep this window open. Use the HTTPS hosted link for headset VR.`);
  if (process.argv.includes('--open') && process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '', `http://localhost:${activePort}`], { windowsHide: true, stdio: 'ignore' });
    child.on('error', () => console.log('Open the localhost address shown above.'));
  }
});

server.listen(port, '0.0.0.0');
