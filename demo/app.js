import { pickBackend } from './backend.js';
import { ROLES, localised } from '../engine/index.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = iso => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const VIEWS = {
  phone: ['Consent tool', 'What a person sees on WhatsApp or a basic phone. Pick a sample person and reply with the numbers.'],
  desk: ['Approval desk', 'The community panel reviews every request before anyone is asked. Every role has to vote, and a decline needs a reason.'],
  register: ['Public register', 'Every request, every decision and its reasons, and anonymous counts. No names, no phone numbers.'],
  about: ['About Ọkàn Commons', 'Community-owned consent for mental health data, built by Kiniso Limited.']
};

const PEOPLE = [
  { phone: '08031110001', name: 'Amaka', note: 'Uses WhatsApp' },
  { phone: '08052220002', name: 'Tunde', note: 'Prefers Pidgin' },
  { phone: '08073330003', name: 'Mama Bisi', note: 'Basic phone, Yorùbá' }
];

let api;
let person = PEOPLE[0];
let skin = 'whatsapp';
const logs = new Map();
let actingAs = 'm-chidi';
let lastRegister = null;

function show(view) {
  if (!VIEWS[view]) view = 'phone';
  for (const k of Object.keys(VIEWS)) $('#v-' + k).hidden = k !== view;
  $$('.nav button').forEach(b => { if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#title').textContent = VIEWS[view][0];
  $('#lede').textContent = VIEWS[view][1];
  if (view === 'desk') renderDesk();
  if (view === 'register') renderRegister();
  if (view === 'phone') renderPhone();
}

function route() { show(location.hash.slice(1) || 'phone'); }

/* ---------- consent tool ---------- */

function bubbleHtml(text) {
  return esc(text).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>');
}

function renderPeople() {
  $('#people').innerHTML = PEOPLE.map((p, i) => `
    <button class="person" data-i="${i}" aria-pressed="${p === person}">
      <span class="av">${esc(p.name[0])}</span>
      <span><b>${esc(p.name)} (sample)</b><small>${esc(p.phone)} · ${esc(p.note)}</small></span>
    </button>`).join('');
}

function renderPhone() {
  const log = logs.get(person.phone) || [];
  $('#log').innerHTML = log.length
    ? log.map(m => `<div class="b${m.me ? ' me' : ''}">${bubbleHtml(m.text)}</div>`).join('')
    : `<div class="b">Send any message to start. Try tapping the button below.</div>`;
  $('#log').scrollTop = $('#log').scrollHeight;
  const last = [...log].reverse().find(m => !m.me);
  const nums = last ? [...last.text.matchAll(/^(\d{1,2}) /gm)].map(m => m[1]) : [];
  const quick = log.length ? nums : ['Hello'];
  $('#quick').innerHTML = quick.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
  $('#wtitle').innerHTML = skin === 'basic'
    ? `*347*65# <small>${esc(person.name)}'s phone</small>`
    : `Ọkàn Commons<small>${esc(person.name)}'s WhatsApp</small>`;
  $('#phone').classList.toggle('basic', skin === 'basic');
  renderPeople();
}

async function sendMsg(text) {
  text = String(text).trim();
  if (!text && skin !== 'basic') return;
  const log = logs.get(person.phone) || [];
  log.push({ me: true, text: text || '(dial)' });
  logs.set(person.phone, log);
  renderPhone();
  try {
    const { reply } = await api.send(person.phone, text, skin === 'basic' ? 'ussd' : 'whatsapp');
    log.push({ me: false, text: reply });
  } catch (e) {
    log.push({ me: false, text: 'Could not reach the server: ' + e.message });
  }
  renderPhone();
}

/* ---------- approval desk ---------- */

function statusChip(s) { return `<span class="chip ${esc(s)}">${esc(s[0].toUpperCase() + s.slice(1))}</span>`; }

function reqBody(r, { forRegister = false } = {}) {
  const rows = [
    ['Who is asking', `${r.requester.name}${r.requester.type ? ', ' + r.requester.type : ''}`],
    ['Why', localised(r.purpose, 'en')],
    ['Exactly what data', localised(r.data, 'en')],
    ['Who will see it', localised(r.access, 'en')],
    ['Community gets back', localised(r.benefit, 'en')],
    ['How long', `${r.durationMonths} months${r.decision?.expiresAt ? ', until ' + day(r.decision.expiresAt) : ''}`]
  ].filter(x => x[1]);
  const langs = ['pcm', 'yo'].filter(l => r.title?.[l]).map(l => l === 'pcm' ? 'Pidgin' : 'Yorùbá');
  return `<dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}
    <dt>Languages</dt><dd>English${langs.length ? ', ' + langs.join(', ') : ' only (translation needed before people are asked)'}</dd></dl>`;
}

function votesList(r, members, showNames) {
  if (!r.votes.length) return '<p class="muted">No votes yet.</p>';
  const name = id => members.find(m => m.id === id)?.name || 'Panel member';
  return `<ul class="votes">${r.votes.map(v => `<li class="${esc(v.vote)}"><b>${v.vote === 'approve' ? 'Approve' : 'Decline'}</b> · ${esc(ROLES[v.role])}${showNames && v.memberId ? ' (' + esc(name(v.memberId)) + ')' : ''}${v.reason ? `<br>${esc(v.reason)}` : ''}${v.conditions ? `<br><span class="muted">Condition: ${esc(v.conditions)}</span>` : ''}</li>`).join('')}</ul>`;
}

async function renderDesk() {
  if (api.mode === 'server' && !api.hasToken()) {
    $('#tokenCard').hidden = false;
    $('#reqs').innerHTML = ''; $('#deskStats').innerHTML = '';
    return;
  }
  $('#tokenCard').hidden = true;
  let d;
  try { d = await api.desk(); } catch (e) { $('#reqs').innerHTML = `<p class="err">${esc(e.message)}</p>`; $('#tokenCard').hidden = false; return; }

  $('#actingCard').hidden = !api.canChooseMember;
  if (api.canChooseMember) {
    $('#actAs').innerHTML = d.members.map(m => `<option value="${esc(m.id)}"${m.id === actingAs ? ' selected' : ''}>${esc(m.name)}, ${esc(ROLES[m.role])}</option>`).join('');
  }
  $('#rulesText').textContent = `Rules: at least ${d.rules.quorum} votes, including one from each role. A split vote is declined. Longest approval: ${d.rules.maxMonths} months.`;

  const count = s => d.requests.filter(r => r.status === s).length;
  $('#deskStats').innerHTML = [['Waiting for the panel', count('pending')], ['Approved', count('approved')], ['Declined', count('declined')], ['Panel members', d.members.length]]
    .map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');

  const order = { pending: 0, approved: 1, declined: 2, expired: 3, closed: 4 };
  const reqs = [...d.requests].sort((a, b) => order[a.status] - order[b.status]);
  $('#reqs').innerHTML = reqs.map(r => {
    const t = r.tally;
    const pct = Math.min(100, Math.round(100 * t.total / d.rules.quorum));
    const missing = t.missingRoles.map(x => ROLES[x]).join(', ');
    const myVote = r.votes.find(v => v.memberId === actingAs);
    return `<article class="card req" data-id="${esc(r.id)}">
      <div class="head"><div><h3>${esc(localised(r.title, 'en'))}</h3><span class="muted">${esc(r.id)} · sent ${day(r.createdAt)}${r.sample ? ' · sample' : ''}</span></div>${statusChip(r.status)}</div>
      ${reqBody(r)}
      ${r.status === 'pending' ? `<div class="muted">${t.total} of ${d.rules.quorum} votes${missing ? ` · still needed from: ${esc(missing)}` : ''}</div><div class="meter"><i style="width:${pct}%"></i></div>` : ''}
      ${votesList(r, d.members, true)}
      ${r.decision?.conditions?.length ? `<p><b>Conditions:</b> ${esc(r.decision.conditions.join('; '))}</p>` : ''}
      ${r.status === 'pending' ? `
      <form class="voteForm" data-id="${esc(r.id)}">
        <div class="row">
          <label>Reason (needed to decline)<textarea name="reason">${esc(myVote?.reason || '')}</textarea></label>
          <label>Condition for approval (optional)<textarea name="conditions">${esc(myVote?.conditions || '')}</textarea></label>
        </div>
        <div class="actions">
          <button class="btn ok" name="vote" value="approve">Approve</button>
          <button class="btn no" name="vote" value="decline">Decline</button>
          ${myVote ? `<span class="muted" style="align-self:center">You voted to ${esc(myVote.vote)}. You can change it until the decision.</span>` : ''}
        </div>
        <p class="err"></p>
      </form>` : ''}
    </article>`;
  }).join('') || '<p class="muted">No requests yet.</p>';
}

/* ---------- register ---------- */

async function renderRegister() {
  const reg = await api.register();
  lastRegister = reg;
  $('#regStats').innerHTML = [['Requests', reg.totals.requests], ['Approved', reg.totals.approved], ['Declined', reg.totals.declined], ['Waiting', reg.totals.pending]]
    .map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
  $('#regList').innerHTML = reg.requests.map(r => `
    <article class="card req">
      <div class="head"><div><h3>${esc(localised(r.title, 'en'))}</h3><span class="muted">${esc(r.id)} · sent ${day(r.submittedAt)}${r.decision?.at ? ' · decided ' + day(r.decision.at) : ''}${r.sample ? ' · sample' : ''}</span></div>${statusChip(r.status)}</div>
      <div class="regRow">
        <div>${reqBody(r, { forRegister: true })}${votesList(r, [], false)}
          ${r.decision?.conditions?.length ? `<p><b>Conditions:</b> ${esc(r.decision.conditions.join('; '))}</p>` : ''}</div>
        <div class="counts">
          <div><b>${r.consent.agreed}</b><span>agreed</span></div>
          <div><b>${r.consent.stillActive}</b><span>still active</span></div>
          <div><b>${r.consent.withdrawn}</b><span>withdrew</span></div>
          <div><b>${r.consent.saidNo}</b><span>said no</span></div>
        </div>
      </div>
    </article>`).join('');
}

/* ---------- boot ---------- */

async function boot() {
  try {
    api = await pickBackend();
  } catch (e) {
    $('#lede').textContent = 'Could not start: ' + e.message;
    return;
  }
  const local = api.mode === 'local';
  $('#modeBadge span').textContent = local ? 'Demo: data stays in this browser' : 'Connected to an Ọkàn server';
  $('#resetBtn').hidden = !local;
  $('#aboutMode').textContent = local
    ? 'This demo runs the real Ọkàn engine inside your browser. Nothing you type leaves this device. Reset demo brings back the sample data.'
    : 'This page is connected to a running Ọkàn server. Desk actions need a panel or admin token.';
  if (!local && !api.simulator) {
    $('#v-phone').innerHTML = '<div class="card"><h2>The phone simulator is off</h2><p>On a real server people use WhatsApp or USSD, so the web simulator is switched off. Set ENABLE_SIMULATOR=1 only for testing.</p></div>';
  }

  $$('.nav button').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.view; }));
  document.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); location.hash = go.dataset.go; }
  });
  window.addEventListener('hashchange', route);

  $('#people')?.addEventListener('click', e => {
    const b = e.target.closest('.person'); if (!b) return;
    person = PEOPLE[Number(b.dataset.i)];
    if (person.name === 'Mama Bisi') skin = 'basic';
    $$('[data-skin]').forEach(x => x.setAttribute('aria-pressed', x.dataset.skin === skin));
    renderPhone();
  });
  $$('[data-skin]').forEach(b => b.addEventListener('click', () => {
    skin = b.dataset.skin;
    $$('[data-skin]').forEach(x => x.setAttribute('aria-pressed', x === b));
    renderPhone();
  }));
  $('#quick')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) sendMsg(b.dataset.q); });
  $('#compose')?.addEventListener('submit', e => { e.preventDefault(); const v = $('#msgIn').value; $('#msgIn').value = ''; sendMsg(v); });

  $('#actAs').addEventListener('change', e => { actingAs = e.target.value; renderDesk(); });
  $('#reqs').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.closest('.voteForm'); if (!f) return;
    const vote = e.submitter?.value;
    try {
      await api.vote(f.dataset.id, actingAs, { vote, reason: f.reason.value, conditions: f.conditions.value });
      await renderDesk();
    } catch (err) { f.querySelector('.err').textContent = err.message; }
  });
  $('#newReq').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await api.submit({
        requester: { name: $('#nr-who').value },
        title: $('#nr-title').value, purpose: $('#nr-why').value, data: $('#nr-data').value,
        access: $('#nr-access').value, benefit: $('#nr-benefit').value, durationMonths: $('#nr-months').value
      });
      e.target.reset(); $('#nrErr').textContent = '';
      await renderDesk();
    } catch (err) { $('#nrErr').textContent = err.message; }
  });
  $('#tokenForm').addEventListener('submit', e => { e.preventDefault(); api.setToken($('#tokenIn').value.trim()); renderDesk(); });
  $('#copyJson').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(lastRegister, null, 2)); $('#copyMsg').textContent = 'Copied.'; }
    catch { $('#copyMsg').textContent = 'Copy was blocked by the browser.'; }
  });
  $('#resetBtn').addEventListener('click', async () => {
    await api.reset(); logs.clear(); route();
  });

  route();
}

boot();
