// Ọkàn Commons server: WhatsApp webhook, USSD callback, approval desk API, public register and demo.
// No dependencies beyond Node 20+. Configure with environment variables (see .env.example).

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createOkan } from '../engine/index.js';
import { loadSampleData } from '../engine/sample-data.js';
import { createFileStore } from './file-store.js';
import { createWhatsApp } from './whatsapp.js';
import { createUssd } from './ussd.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;

if (!env.OKAN_SECRET || env.OKAN_SECRET.length < 16) {
  console.error('Set OKAN_SECRET to a random value of at least 16 characters. It protects phone numbers.');
  process.exit(1);
}

const store = await createFileStore(env.DATA_FILE || join(ROOT, 'data', 'okan.json'));
const okan = createOkan({ store, secret: env.OKAN_SECRET });

if (env.SEED_SAMPLE === '1' && (await store.list('requests')).length === 0) {
  await loadSampleData(okan);
  console.log('Loaded sample panel and requests.');
}

// Panel tokens: DESK_TOKENS="memberId:token,memberId:token". Admin token can submit and close requests.
const hash = s => createHash('sha256').update(String(s)).digest();
const memberTokens = new Map(
  (env.DESK_TOKENS || '').split(',').map(p => p.trim()).filter(Boolean).map(p => {
    const i = p.indexOf(':');
    return [p.slice(0, i), hash(p.slice(i + 1))];
  })
);
const adminToken = env.DESK_ADMIN_TOKEN ? hash(env.DESK_ADMIN_TOKEN) : null;

function whoIs(req) {
  const m = (req.headers.authorization || '').match(/^Bearer\s+(.+)$/);
  if (!m) return null;
  const h = hash(m[1]);
  if (adminToken && timingSafeEqual(h, adminToken)) return { admin: true };
  for (const [memberId, t] of memberTokens) if (timingSafeEqual(h, t)) return { memberId };
  return null;
}

const whatsapp = createWhatsApp({
  okan,
  verifyToken: env.WA_VERIFY_TOKEN,
  accessToken: env.WA_ACCESS_TOKEN,
  phoneNumberId: env.WA_PHONE_NUMBER_ID,
  appSecret: env.WA_APP_SECRET
});
const ussd = createUssd({ okan });
const simulator = env.ENABLE_SIMULATOR === '1';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8' };

function send(res, status, body, type = 'application/json') {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store'
  });
  res.end(data);
}

function readBody(req, limit = 100_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Too large'), { status: 413 })); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parse(raw, req) {
  const type = req.headers['content-type'] || '';
  if (type.includes('application/json')) return JSON.parse(raw.toString('utf8') || '{}');
  return Object.fromEntries(new URLSearchParams(raw.toString('utf8')));
}

async function serveStatic(res, urlPath) {
  const allowed = ['/demo/', '/engine/'];
  if (!allowed.some(p => urlPath.startsWith(p))) return false;
  let file = normalize(join(ROOT, decodeURIComponent(urlPath)));
  if (!file.startsWith(ROOT)) return false;
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    send(res, 200, await readFile(file), TYPES[extname(file)] || 'application/octet-stream');
    return true;
  } catch {
    return false;
  }
}

async function deskView(user) {
  const requests = await okan.desk.listRequests();
  const members = await okan.desk.listMembers();
  return {
    you: user.admin ? { admin: true } : members.find(m => m.id === user.memberId) || { id: user.memberId },
    members: members.map(m => ({ id: m.id, name: m.name, role: m.role })),
    rules: okan.desk.rules,
    requests: requests.map(r => ({ ...r, tally: okan.desk.tally(r) }))
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;
  try {
    if (req.method === 'GET' && (path === '/' || path === '/demo')) {
      res.writeHead(302, { Location: '/demo/' }); return res.end();
    }
    if (req.method === 'GET' && await serveStatic(res, path)) return;

    if (path === '/api/health') return send(res, 200, { ok: true, mode: 'server', simulator, whatsapp: Boolean(env.WA_ACCESS_TOKEN) });
    if (path === '/api/register' && req.method === 'GET') return send(res, 200, await okan.register());

    if (path === '/api/sim' && req.method === 'POST') {
      if (!simulator) return send(res, 404, { error: 'The web simulator is switched off on this server.' });
      const body = parse(await readBody(req), req);
      return send(res, 200, await okan.handleMessage(String(body.phone || ''), String(body.text || ''), 'web'));
    }

    if (path === '/webhooks/whatsapp') {
      if (req.method === 'GET') { const r = whatsapp.verify(url.searchParams); return send(res, r.status, r.body, 'text/plain'); }
      if (req.method === 'POST') { const r = await whatsapp.receive(await readBody(req), req.headers['x-hub-signature-256']); return send(res, r.status, r.body, 'text/plain'); }
    }

    if (path === '/ussd' && req.method === 'POST') {
      const body = parse(await readBody(req), req);
      return send(res, 200, await ussd.handle(body), 'text/plain; charset=utf-8');
    }

    if (path.startsWith('/api/desk/')) {
      const user = whoIs(req);
      if (!user) return send(res, 401, { error: 'A panel or admin token is needed.' });
      const body = req.method === 'POST' ? parse(await readBody(req), req) : {};

      if (path === '/api/desk/requests' && req.method === 'GET') return send(res, 200, await deskView(user));
      if (path === '/api/desk/requests' && req.method === 'POST') {
        if (!user.admin) return send(res, 403, { error: 'Only the desk administrator can add requests.' });
        return send(res, 201, await okan.desk.submitRequest(body));
      }
      if (path === '/api/desk/members' && req.method === 'POST') {
        if (!user.admin) return send(res, 403, { error: 'Only the desk administrator can add panel members.' });
        return send(res, 201, await okan.desk.addMember(body));
      }
      const m = path.match(/^\/api\/desk\/requests\/([A-Z0-9-]+)\/(vote|close)$/);
      if (m && req.method === 'POST') {
        if (m[2] === 'vote') {
          if (!user.memberId) return send(res, 403, { error: 'Only panel members can vote.' });
          return send(res, 200, await okan.desk.vote(m[1], user.memberId, body));
        }
        if (!user.admin) return send(res, 403, { error: 'Only the desk administrator can close a request.' });
        return send(res, 200, await okan.desk.closeRequest(m[1], body.reason));
      }
    }

    send(res, 404, { error: 'Not found' });
  } catch (e) {
    send(res, e.status || 400, { error: e.message });
  }
});

const port = Number(env.PORT || 3000);
server.listen(port, () => console.log(`Ọkàn Commons running on http://localhost:${port}`));
