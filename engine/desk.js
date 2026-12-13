// The community approval desk.
// Every request to use the data goes to a panel. Nothing can be offered to people
// for consent until the panel has approved it, and every decision lands on the public register.

import { requestId, addMonths } from './ids.js';

export const ROLES = {
  youth: 'Young person',
  lived: 'Person with lived experience',
  chw: 'Community health worker'
};

export const DEFAULT_RULES = {
  quorum: 3,              // votes needed before a decision
  requireAllRoles: true,  // at least one vote from each role
  maxMonths: 24           // longest use the panel can approve
};

const LANGS = ['en', 'pcm', 'yo'];
const TEXT_FIELDS = ['title', 'purpose', 'data', 'access', 'benefit'];

function cleanText(v, max = 600) {
  return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanLocalised(v, max) {
  if (typeof v === 'string') return { en: cleanText(v, max) };
  const out = {};
  for (const l of LANGS) if (v && v[l]) out[l] = cleanText(v[l], max);
  return out;
}

export function createDesk(store, rules = DEFAULT_RULES, now = () => new Date().toISOString()) {
  rules = { ...DEFAULT_RULES, ...rules };

  async function refresh(req) {
    if (req.status === 'approved' && req.decision?.expiresAt && req.decision.expiresAt <= now()) {
      req.status = 'expired';
      await store.put('requests', req.id, req);
    }
    return req;
  }

  async function getRequest(id) {
    const r = await store.get('requests', id);
    return r ? refresh(r) : null;
  }

  async function listRequests() {
    const all = await store.list('requests');
    for (const r of all) await refresh(r);
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async function submitRequest(input) {
    const req = {
      id: input.id || requestId(),
      createdAt: input.createdAt || now(),
      status: 'pending',
      requester: { name: cleanText(input.requester?.name ?? input.requester, 120), type: cleanText(input.requester?.type ?? '', 60) },
      durationMonths: Math.max(1, Math.min(rules.maxMonths, Math.round(Number(input.durationMonths) || 12))),
      votes: [],
      decision: null,
      sample: Boolean(input.sample)
    };
    for (const f of TEXT_FIELDS) req[f] = cleanLocalised(input[f], f === 'title' ? 120 : 600);
    if (!req.title.en || !req.purpose.en || !req.data.en) throw new Error('A request needs a title, a purpose and a description of the data, at least in English.');
    if (!req.requester.name) throw new Error('A request needs the name of who is asking.');
    await store.put('requests', req.id, req);
    return req;
  }

  async function addMember({ id, name, role }) {
    if (!ROLES[role]) throw new Error('Unknown panel role: ' + role);
    const m = { id: cleanText(id, 40), name: cleanText(name, 80), role, active: true };
    await store.put('members', m.id, m);
    return m;
  }

  async function listMembers() {
    return (await store.list('members')).filter(m => m.active);
  }

  function tally(req) {
    const approve = req.votes.filter(v => v.vote === 'approve').length;
    const decline = req.votes.filter(v => v.vote === 'decline').length;
    const roles = new Set(req.votes.map(v => v.role));
    const allRoles = Object.keys(ROLES).every(r => roles.has(r));
    const ready = req.votes.length >= rules.quorum && (!rules.requireAllRoles || allRoles);
    const missingRoles = Object.keys(ROLES).filter(r => !roles.has(r));
    return { approve, decline, total: req.votes.length, ready, missingRoles, needed: Math.max(0, rules.quorum - req.votes.length) };
  }

  async function vote(id, memberId, { vote, reason = '', conditions = '' }) {
    const req = await getRequest(id);
    if (!req) throw new Error('No request with that id.');
    if (req.status !== 'pending') throw new Error('This request has already been decided.');
    const member = await store.get('members', memberId);
    if (!member || !member.active) throw new Error('Only panel members can vote.');
    if (vote !== 'approve' && vote !== 'decline') throw new Error('A vote is either approve or decline.');
    if (vote === 'decline' && !cleanText(reason)) throw new Error('Please give a reason when you decline, so it can go on the public register.');

    req.votes = req.votes.filter(v => v.memberId !== memberId); // a member can change their vote before the decision
    req.votes.push({ memberId, role: member.role, vote, reason: cleanText(reason, 400), conditions: cleanText(conditions, 400), at: now() });

    const t = tally(req);
    if (t.ready) {
      // Ties are declined: when the panel is split, the safer answer is no.
      const approved = t.approve > t.decline;
      const at = now();
      req.status = approved ? 'approved' : 'declined';
      req.decision = {
        outcome: req.status,
        at,
        expiresAt: approved ? addMonths(at, req.durationMonths) : null,
        reasons: req.votes.filter(v => v.reason).map(v => v.reason),
        conditions: approved ? req.votes.filter(v => v.vote === 'approve' && v.conditions).map(v => v.conditions) : []
      };
    }
    await store.put('requests', req.id, req);
    return { request: req, tally: tally(req) };
  }

  async function closeRequest(id, reason) {
    const req = await getRequest(id);
    if (!req) throw new Error('No request with that id.');
    req.status = 'closed';
    req.decision = { ...(req.decision || {}), closedAt: now(), closedReason: cleanText(reason, 400) };
    await store.put('requests', req.id, req);
    return req;
  }

  async function openForConsent() {
    return (await listRequests()).filter(r => r.status === 'approved');
  }

  return { rules, getRequest, listRequests, submitRequest, addMember, listMembers, vote, tally, closeRequest, openForConsent };
}

export function localised(field, lang) {
  if (!field) return '';
  return field[lang] || field.en || '';
}
