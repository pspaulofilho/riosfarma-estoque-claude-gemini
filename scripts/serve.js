#!/usr/bin/env node
/* Servidor estático local apenas para desenvolvimento/testes (http://localhost:PORT).
 * Uso: node scripts/serve.js [porta]  — serve a raiz do projeto: /frontend/ (modular) e /dist/ (independente). */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FRONT = path.join(ROOT, 'frontend');
const port = Number(process.argv[2]) || Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.xlsx': 'application/octet-stream', '.pdf': 'application/pdf', '.csv': 'text/csv' };

function safeResolve(base, relPath) {
  const file = path.normalize(path.join(base, relPath));
  if ((file !== base && !file.startsWith(base + path.sep)) || /node_modules/.test(file)) return null;
  return file;
}

function sendFile(res, f) {
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}

http.createServer((req, res) => {
  let p;
  try {
    p = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (_) {
    res.writeHead(400);
    return res.end('400');
  }
  if (p === '/') p = '/frontend/index.html';
  let base = ROOT;
  // Arquivos de teste locais (relatórios reais NÃO ficam no projeto): RF_FIXTURES=pasta node scripts/serve.js
  if (p.startsWith('/__fixtures/') && process.env.RF_FIXTURES) {
    base = path.resolve(process.env.RF_FIXTURES);
    p = p.slice('/__fixtures'.length);
  }
  const primary = safeResolve(base, p);
  if (!primary) { res.writeHead(403); return res.end(); }

  const tryServe = (candidate, onMissing) => {
    fs.stat(candidate, (err, st) => {
      if (err) return onMissing();
      if (!st.isDirectory()) return sendFile(res, candidate);
      const idx = path.join(candidate, 'index.html');
      fs.stat(idx, (err2, st2) => {
        if (err2 || !st2.isFile()) return onMissing();
        sendFile(res, idx);
      });
    });
  };

  tryServe(primary, () => {
    if (base !== ROOT) { res.writeHead(404); return res.end('404'); }
    const fallback = safeResolve(FRONT, p);
    if (!fallback) { res.writeHead(404); return res.end('404'); }
    tryServe(fallback, () => { res.writeHead(404); res.end('404'); });
  });
}).listen(port, '0.0.0.0', () => console.log(`RIOSFARMA dev: http://0.0.0.0:${port}/  ·  http://0.0.0.0:${port}/frontend/`));

