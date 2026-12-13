// Two ways the demo can run:
//  - local: the whole engine runs in this browser with sample data (static hosting, nothing leaves the device)
//  - server: the page talks to a running Ọkàn server (npm start) through its API

import { createOkan, createMemoryStore } from '../engine/index.js';
import { loadSampleData } from '../engine/sample-data.js';

const KEY = 'okan-demo-v1';
const DEMO_SECRET = 'demo-only-secret-not-for-real-use';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
function save(store) {
  try { localStorage.setItem(KEY, JSON.stringify(store.snapshot())); } catch { /* storage may be unavailable */ }
}

export async function localBackend() {
  let store, okan;
  async function boot(fresh) {
    const saved = fresh ? null : load();
    store = createMemoryStore(saved || {});
    okan = createOkan({ store, secret: DEMO_SECRET });
    if (!saved) { await loadSampleData(okan); save(store); }
  }
  await boot(false);
  const after = async v => { save(store); return v; };

  return {
    mode: 'local',
    canChooseMember: true,
    async send(phone, text, channel) { return after(await okan.handleMessage(phone, text, channel)); },
    async desk() {
      const requests = await okan.desk.listRequests();
      return { members: await okan.desk.listMembers(), rules: okan.desk.rules, requests: requests.map(r => ({ ...r, tally: okan.desk.tally(r) })) };
    },
    async submit(input) { return after(await okan.desk.submitRequest(input)); },
    async vote(id, memberId, v) { return after(await okan.desk.vote(id, memberId, v)); },
    async register() { return okan.register(); },
    async reset() { try { localStorage.removeItem(KEY); } catch {} await boot(true); }
  };
}

export async function serverBackend() {
  const token = () => { try { return sessionStorage.getItem('okan-token') || ''; } catch { return ''; } };
  async function call(path, opts = {}) {
    const res = await fetch(path, {
      ...opts,
      headers: { 'Content-Type': 'application/json', ...(token() ? { Authorization: 'Bearer ' + token() } : {}) }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }
  const health = await call('/api/health');
  return {
    mode: 'server',
    simulator: health.simulator,
    canChooseMember: false,
    setToken(t) { try { sessionStorage.setItem('okan-token', t); } catch {} },
    hasToken: () => Boolean(token()),
    send: (phone, text) => call('/api/sim', { method: 'POST', body: JSON.stringify({ phone, text }) }),
    desk: () => call('/api/desk/requests'),
    submit: input => call('/api/desk/requests', { method: 'POST', body: JSON.stringify(input) }),
    vote: (id, _memberId, v) => call(`/api/desk/requests/${id}/vote`, { method: 'POST', body: JSON.stringify(v) }),
    register: () => call('/api/register'),
    reset: null
  };
}

export async function pickBackend() {
  try {
    const r = await fetch('/api/health', { cache: 'no-store' });
    if (r.ok && (await r.clone().json()).mode === 'server') return serverBackend();
  } catch { /* no server: static hosting */ }
  return localBackend();
}
