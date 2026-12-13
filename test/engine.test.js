import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOkan, createMemoryStore } from '../engine/index.js';
import { loadSampleData } from '../engine/sample-data.js';

const SECRET = 'test-secret-that-is-long-enough';

async function setup() {
  const store = createMemoryStore();
  const okan = createOkan({ store, secret: SECRET });
  const ids = await loadSampleData(okan);
  return { okan, store, ids };
}

async function chat(okan, phone, ...inputs) {
  let r;
  for (const i of inputs) r = await okan.handleMessage(phone, i);
  return r;
}

test('the panel decision follows the rules', async () => {
  const { okan, ids } = await setup();
  assert.equal((await okan.desk.getRequest(ids.survey)).status, 'approved');
  assert.equal((await okan.desk.getRequest(ids.ads)).status, 'declined');
  assert.equal((await okan.desk.getRequest(ids.clinic)).status, 'pending');
});

test('a decision needs every role, not just enough votes', async () => {
  const { okan, ids } = await setup();
  await okan.desk.vote(ids.clinic, 'm-chidi', { vote: 'approve' });
  await okan.desk.vote(ids.clinic, 'm-ife', { vote: 'approve' }); // changing a vote does not add one
  let r = await okan.desk.getRequest(ids.clinic);
  assert.equal(r.status, 'pending');
  assert.deepEqual(okan.desk.tally(r).missingRoles.sort(), ['chw', 'lived']);
  await okan.desk.vote(ids.clinic, 'm-kemi', { vote: 'approve' });
  r = await okan.desk.getRequest(ids.clinic);
  assert.equal(r.status, 'pending');
  await okan.desk.vote(ids.clinic, 'm-halima', { vote: 'approve' });
  r = await okan.desk.getRequest(ids.clinic);
  assert.equal(r.status, 'approved');
});

test('declining needs a reason and a tie is declined', async () => {
  const { okan, ids } = await setup();
  await assert.rejects(okan.desk.vote(ids.clinic, 'm-kemi', { vote: 'decline' }), /reason/);
  await okan.desk.vote(ids.clinic, 'm-kemi', { vote: 'decline', reason: 'Not enough detail' });
  await okan.desk.vote(ids.clinic, 'm-chidi', { vote: 'decline', reason: 'Same' });
  await okan.desk.vote(ids.clinic, 'm-halima', { vote: 'approve' });
  const r = await okan.desk.getRequest(ids.clinic);
  assert.equal(r.status, 'declined');
});

test('people only see approved requests, agree, get a receipt and can withdraw', async () => {
  const { okan, store } = await setup();
  let r = await chat(okan, '08031234567', 'hello');
  assert.match(r.reply, /Choose your language/);
  r = await chat(okan, '08031234567', '1', '1');
  assert.match(r.reply, /Youth wellbeing survey analysis/);
  assert.doesNotMatch(r.reply, /advertising/);
  assert.doesNotMatch(r.reply, /counselling clinic/);
  r = await chat(okan, '08031234567', '1');
  assert.match(r.reply, /What the community gets back/);
  r = await chat(okan, '08031234567', '1');
  const code = r.reply.match(/OK-[A-Z0-9]+/)[0];
  assert.equal(r.final, true);

  const stored = await store.get('consents', code);
  assert.equal(stored.decision, 'granted');
  assert.doesNotMatch(JSON.stringify(store.snapshot()), /8031234567/);

  r = await chat(okan, '+234 803 123 4567', `withdraw ${code}`);
  assert.match(r.reply, /withdrawn/);
  assert.ok((await store.get('consents', code)).withdrawnAt);
});

test('one person cannot withdraw another person’s receipt', async () => {
  const { okan } = await setup();
  const r = await chat(okan, '08030000001', 'hi', '1', '1', '1', '1');
  const code = r.reply.match(/OK-[A-Z0-9]+/)[0];
  const other = await chat(okan, '08030000002', `WITHDRAW ${code}`);
  assert.match(other.reply, /could not find/);
});

test('Pidgin and Yorùbá flows work', async () => {
  const { okan } = await setup();
  let r = await chat(okan, '08039999999', 'hi', '3', '1', '1');
  assert.match(r.reply, /Ìtúpalẹ̀ ìwádìí àlàáfíà àwọn ọ̀dọ́/);
  assert.match(r.reply, /Mo gbà/);
  r = await chat(okan, '08038888888', 'hi', '2', '4');
  assert.match(r.reply, /community panel/);
});

test('deleting my details withdraws consents and unlinks records but keeps counts', async () => {
  const { okan, store, ids } = await setup();
  await chat(okan, '08037777777', 'hi', '1', '1', '1', '1');
  await chat(okan, '08037777777', 'menu', '6', '1');
  const reg = await okan.register();
  const row = reg.requests.find(x => x.id === ids.survey);
  assert.equal(row.consent.agreed, 1);
  assert.equal(row.consent.withdrawn, 1);
  assert.ok((await store.list('consents')).every(c => c.personRef === null));
  assert.equal((await store.list('sessions')).length, 0);
});

test('the public register holds no personal data', async () => {
  const { okan } = await setup();
  await chat(okan, '08036666666', 'hi', '1', '1', '1', '2');
  const text = JSON.stringify(await okan.register());
  assert.doesNotMatch(text, /P-[0-9a-f]{8}/);
  assert.doesNotMatch(text, /m-ife|Ifeoluwa/);
  assert.doesNotMatch(text, /8036666666/);
});

test('approved requests expire after their time is up', async () => {
  let t = new Date('2027-01-01T00:00:00Z');
  const store = createMemoryStore();
  const okan = createOkan({ store, secret: SECRET, now: () => t.toISOString() });
  const ids = await loadSampleData(okan);
  assert.equal((await okan.desk.getRequest(ids.survey)).status, 'approved');
  t = new Date('2028-01-02T00:00:00Z');
  assert.equal((await okan.desk.getRequest(ids.survey)).status, 'expired');
  const r = await okan.handleMessage('08035555555', 'hi');
  const r2 = await chat(okan, '08035555555', '1', '1');
  assert.ok(r && /no open requests/.test(r2.reply));
});
