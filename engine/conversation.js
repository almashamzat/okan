// The consent tool: one conversation engine for WhatsApp, USSD on basic phones and the web demo.
// Everything is driven by numbered replies so it works the same on any phone.

import { LANG_PROMPT, msg, formatDate } from './i18n.js';
import { localised } from './desk.js';
import { personRef, receiptCode, randomCode } from './ids.js';

const LANG_BY_NUMBER = { '1': 'en', '2': 'pcm', '3': 'yo' };

export function createConversation({ store, desk, secret, now = () => new Date().toISOString() }) {
  if (!secret || String(secret).length < 16) throw new Error('A secret of at least 16 characters is needed to protect phone numbers.');

  const say = (text, final = false) => ({ reply: text, final });

  async function consentsFor(ref) {
    return (await store.list('consents')).filter(c => c.personRef === ref);
  }

  function consentStatus(c, req) {
    if (c.decision === 'refused') return 'refused';
    if (c.withdrawnAt) return 'withdrawn';
    if (!req || req.status !== 'approved') return 'ended';
    return 'active';
  }

  async function activeConsents(ref) {
    const out = [];
    for (const c of await consentsFor(ref)) {
      const req = await desk.getRequest(c.requestId);
      if (consentStatus(c, req) === 'active') out.push({ c, req });
    }
    return out;
  }

  function detailText(req, lang) {
    let missing = false;
    const L = f => {
      const v = req[f]?.[lang];
      if (!v && req[f]?.en) missing = true;
      return localised(req[f], lang);
    };
    const lines = [
      `*${L('title')}*`,
      `${msg(lang, 'who')}: ${req.requester.name}`,
      `${msg(lang, 'what')}: ${L('data')}`,
      `${msg(lang, 'why')}: ${L('purpose')}`
    ];
    if (req.access?.en) lines.push(`${msg(lang, 'access')}: ${L('access')}`);
    lines.push(`${msg(lang, 'how_long')}: ${req.durationMonths} ${msg(lang, 'months')} (${msg(lang, 'until')} ${formatDate(req.decision.expiresAt, lang)})`);
    if (req.benefit?.en) lines.push(`${msg(lang, 'benefit')}: ${L('benefit')}`);
    if (req.decision.conditions?.length) lines.push(`${msg(lang, 'conditions')}: ${req.decision.conditions.join('; ')}`);
    lines.push(msg(lang, 'never_shared'));
    if (missing) lines.push(msg(lang, 'untranslated'));
    return lines.join('\n') + '\n\n' + msg(lang, 'choose');
  }

  async function showList(s) {
    const open = await desk.openForConsent();
    if (!open.length) { s.step = 'menu'; return say(msg(s.lang, 'none_open') + '\n\n' + msg(s.lang, 'menu')); }
    s.step = 'list';
    s.ctx = { ids: open.map(r => r.id) };
    const items = open.map((r, i) => `${i + 1} ${localised(r.title, s.lang)} (${r.requester.name})`);
    return say([msg(s.lang, 'list_header'), ...items, msg(s.lang, 'back')].join('\n'));
  }

  async function showReceipts(s, ref) {
    const rows = [];
    for (const c of await consentsFor(ref)) {
      const req = await desk.getRequest(c.requestId);
      const st = consentStatus(c, req);
      if (st === 'refused') continue;
      rows.push(`${c.receipt}: ${req ? localised(req.title, s.lang) : c.requestId} (${msg(s.lang, 'st_' + st)}, ${formatDate(c.at, s.lang)})`);
    }
    s.step = 'menu';
    if (!rows.length) return say(msg(s.lang, 'receipts_none') + '\n\n' + msg(s.lang, 'menu'));
    return say([msg(s.lang, 'receipts_header'), ...rows].join('\n') + '\n\n' + msg(s.lang, 'menu'));
  }

  async function showWithdrawList(s, ref) {
    const act = await activeConsents(ref);
    if (!act.length) { s.step = 'menu'; return say(msg(s.lang, 'withdraw_none') + '\n\n' + msg(s.lang, 'menu')); }
    s.step = 'withdraw_list';
    s.ctx = { receipts: act.map(a => a.c.receipt) };
    const items = act.map((a, i) => `${i + 1} ${a.c.receipt}: ${localised(a.req.title, s.lang)}`);
    return say([msg(s.lang, 'withdraw_choose'), ...items, msg(s.lang, 'back')].join('\n'));
  }

  async function withdraw(s, ref, code) {
    const c = await store.get('consents', code);
    if (!c || c.personRef !== ref || c.decision !== 'granted') return say(msg(s.lang, 'withdraw_unknown') + '\n\n' + msg(s.lang, 'menu'));
    if (!c.withdrawnAt) {
      c.withdrawnAt = now();
      await store.put('consents', code, c);
    }
    s.step = 'menu';
    return say(msg(s.lang, 'withdrawn', { code }), true);
  }

  async function handleMessage(phone, text, channel = 'web') {
    const ref = await personRef(phone, secret);
    const s = (await store.get('sessions', ref)) || { personRef: ref, lang: null, step: 'lang', ctx: {} };
    const input = String(text ?? '').trim();
    const upper = input.toUpperCase();
    let out;

    const wd = upper.match(/^WITHDRAW\s+(OK-[A-Z0-9]{4,10})$/);
    if (wd) {
      s.lang ??= 'en';
      out = await withdraw(s, ref, wd[1]);
    } else if (['HELLO', 'HI', 'START', 'MENU', ''].includes(upper)) {
      if (!s.lang) { s.step = 'lang'; out = say(LANG_PROMPT); } else { s.step = 'menu'; out = say(msg(s.lang, 'menu')); }
    } else if (['LANG', 'LANGUAGE', 'EDE', 'ÈDÈ'].includes(upper)) {
      s.step = 'lang'; out = say(LANG_PROMPT);
    } else {
      out = await step(s, ref, input, channel);
    }

    if (s.deleted) {
      await store.delete('sessions', ref);
    } else {
      s.updatedAt = now();
      await store.put('sessions', ref, s);
    }
    return out;
  }

  async function step(s, ref, input, channel) {
    const lang = s.lang || 'en';
    const n = input.replace(/[^\d]/g, '');
    switch (s.step) {
      case 'lang': {
        const l = LANG_BY_NUMBER[n];
        if (!l) return say(LANG_PROMPT);
        s.lang = l; s.step = 'menu';
        return say(msg(l, 'menu'));
      }
      case 'menu': {
        if (n === '1') return showList(s);
        if (n === '2') return showReceipts(s, ref);
        if (n === '3') return showWithdrawList(s, ref);
        if (n === '4') return say(msg(lang, 'how') + '\n\n' + msg(lang, 'menu'));
        if (n === '5') { s.step = 'lang'; return say(LANG_PROMPT); }
        if (n === '6') { s.step = 'delete_confirm'; return say(msg(lang, 'delete_confirm')); }
        return say(msg(lang, 'invalid') + '\n\n' + msg(lang, 'menu'));
      }
      case 'list': {
        if (n === '0') { s.step = 'menu'; return say(msg(lang, 'menu')); }
        const id = s.ctx.ids?.[Number(n) - 1];
        const req = id && await desk.getRequest(id);
        if (!req || req.status !== 'approved') return showList(s);
        s.step = 'detail'; s.ctx = { id };
        return say(detailText(req, lang));
      }
      case 'detail': {
        const req = await desk.getRequest(s.ctx.id);
        if (!req || req.status !== 'approved') return showList(s);
        if (n === '0') return showList(s);
        if (n === '1') {
          const existing = (await consentsFor(ref)).find(c => c.requestId === req.id && c.decision === 'granted' && !c.withdrawnAt);
          s.step = 'menu';
          if (existing) return say(msg(lang, 'already', { code: existing.receipt }) + '\n\n' + msg(lang, 'menu'));
          let code;
          do { code = receiptCode(); } while (await store.get('consents', code));
          await store.put('consents', code, {
            receipt: code, personRef: ref, requestId: req.id, decision: 'granted', lang, channel, at: now(), withdrawnAt: null
          });
          return say(msg(lang, 'agreed', { code, title: localised(req.title, lang), date: formatDate(req.decision.expiresAt, lang) }), true);
        }
        if (n === '2') {
          const id = 'NO-' + randomCode(8);
          await store.put('consents', id, { receipt: id, personRef: ref, requestId: req.id, decision: 'refused', lang, channel, at: now(), withdrawnAt: null });
          s.step = 'menu';
          return say(msg(lang, 'refused'), true);
        }
        return say(msg(lang, 'invalid') + '\n\n' + detailText(req, lang));
      }
      case 'withdraw_list': {
        if (n === '0') { s.step = 'menu'; return say(msg(lang, 'menu')); }
        const code = s.ctx.receipts?.[Number(n) - 1];
        if (!code) return showWithdrawList(s, ref);
        const c = await store.get('consents', code);
        const req = c && await desk.getRequest(c.requestId);
        s.step = 'withdraw_confirm'; s.ctx = { code };
        return say(msg(lang, 'withdraw_confirm', { code, title: req ? localised(req.title, lang) : '' }));
      }
      case 'withdraw_confirm': {
        if (n === '1') return withdraw(s, ref, s.ctx.code);
        s.step = 'menu';
        return say(msg(lang, 'menu'));
      }
      case 'delete_confirm': {
        if (n !== '1') { s.step = 'menu'; return say(msg(lang, 'menu')); }
        const t = now();
        for (const c of await consentsFor(ref)) {
          if (c.decision === 'granted' && !c.withdrawnAt) c.withdrawnAt = t;
          c.personRef = null; // keeps the anonymous counts on the register, drops the link to this person
          await store.put('consents', c.receipt, c);
        }
        s.deleted = true;
        return say(msg(lang, 'deleted'), true);
      }
      default:
        s.step = s.lang ? 'menu' : 'lang';
        return say(s.lang ? msg(lang, 'menu') : LANG_PROMPT);
    }
  }

  return { handleMessage };
}
