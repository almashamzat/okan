// USSD adapter for basic phones, in the format used by Africa's Talking.
// The gateway posts sessionId, phoneNumber and text, where text holds every reply so far
// joined by "*". We pass only the newest reply to the engine, which keeps its own state.
// USSD screens hold about 182 characters, so long messages are split into pages: 98 shows the next page.

const LIMIT = 160;
const MORE = '\n98 More';

export function createUssd({ okan }) {
  const pages = new Map(); // sessionId -> { rest, final, at }

  function paginate(sessionId, text, final) {
    if (text.length <= LIMIT + MORE.length) {
      pages.delete(sessionId);
      return (final ? 'END ' : 'CON ') + text;
    }
    let cut = text.lastIndexOf('\n', LIMIT);
    if (cut < LIMIT / 2) cut = text.lastIndexOf(' ', LIMIT);
    if (cut < LIMIT / 2) cut = LIMIT;
    pages.set(sessionId, { rest: text.slice(cut).trim(), final, at: Date.now() });
    return 'CON ' + text.slice(0, cut).trim() + MORE;
  }

  async function handle({ sessionId, phoneNumber, text }) {
    for (const [k, v] of pages) if (Date.now() - v.at > 10 * 60 * 1000) pages.delete(k);
    const parts = String(text || '').split('*');
    const latest = parts[parts.length - 1].trim();

    const pending = pages.get(sessionId);
    if (pending && latest === '98') return paginate(sessionId, pending.rest, pending.final);
    pages.delete(sessionId);

    const { reply, final } = await okan.handleMessage(phoneNumber, latest, 'ussd');
    return paginate(sessionId, reply.replace(/\*/g, ''), final);
  }

  return { handle };
}
