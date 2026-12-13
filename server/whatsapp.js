// WhatsApp Cloud API adapter (Meta). See docs/deploy.md for setup.
// Incoming messages arrive on a webhook; replies go out through the Graph API.

import { createHmac, timingSafeEqual } from 'node:crypto';

const GRAPH = 'https://graph.facebook.com/v21.0';

export function createWhatsApp({ okan, verifyToken, accessToken, phoneNumberId, appSecret, log = console }) {
  function verify(query) {
    if (query.get('hub.mode') === 'subscribe' && verifyToken && query.get('hub.verify_token') === verifyToken) {
      return { status: 200, body: query.get('hub.challenge') || '' };
    }
    return { status: 403, body: 'Forbidden' };
  }

  function signatureOk(rawBody, header) {
    if (!appSecret) return true; // allowed for local testing only; set WA_APP_SECRET in production
    if (!header?.startsWith('sha256=')) return false;
    const expected = createHmac('sha256', appSecret).update(rawBody).digest();
    const given = Buffer.from(header.slice(7), 'hex');
    return given.length === expected.length && timingSafeEqual(given, expected);
  }

  async function send(to, text) {
    if (!accessToken || !phoneNumberId) {
      log.warn('[whatsapp] not configured, reply not sent');
      return;
    }
    const res = await fetch(`${GRAPH}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text.slice(0, 4096) } })
    });
    if (!res.ok) log.error('[whatsapp] send failed', res.status, await res.text());
  }

  async function receive(rawBody, signature) {
    if (!signatureOk(rawBody, signature)) return { status: 401, body: 'Bad signature' };
    let payload;
    try { payload = JSON.parse(rawBody.toString('utf8')); } catch { return { status: 400, body: 'Bad JSON' }; }

    const messages = [];
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        for (const m of change.value?.messages || []) messages.push(m);
      }
    }
    // Reply after acknowledging, so Meta does not retry while we work.
    queueMicrotask(async () => {
      for (const m of messages) {
        const text = m.text?.body ?? m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id ?? m.button?.text ?? '';
        try {
          const { reply } = await okan.handleMessage(m.from, text, 'whatsapp');
          await send(m.from, reply);
        } catch (e) {
          log.error('[whatsapp] handling failed', e.message);
        }
      }
    });
    return { status: 200, body: 'OK' };
  }

  return { verify, receive, send };
}
