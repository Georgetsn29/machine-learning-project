import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { ObjectId } from 'mongodb';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import { HttpError } from '../src/errors.js';
import { connectMl } from '../src/ml.js';
import { startMl } from './start-ml.js';

// Needs a running MongoDB; works in its own temporary database and removes it at the end.
let service, server, base, mongo, db;
const codes = new Map(); // the last code "emailed" to each address
before(async () => {
  service = await startMl();
  ({ client: mongo, db } = await openDatabase({ url: process.env.MONGODB_URL, name: `ml_project_test_${process.pid}` }));
  server = createApp(db, connectMl({ url: service.url }), async (email, code) => {
    if (email.startsWith('unreachable')) throw new HttpError(502, 'no');
    codes.set(email, code);
  }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  service?.stop();
  server?.close();
  await db?.dropDatabase();
  await mongo?.close();
});

function client() {
  let cookie = '';
  return async (method, path, body, type = 'application/json') => {
    const response = await fetch(base + path, {
      method,
      headers: { cookie, ...(body !== undefined && { 'content-type': type }) },
      body: body === undefined || type !== 'application/json' ? body : JSON.stringify(body),
    });
    const [set] = response.headers.getSetCookie();
    if (set) cookie = set.split(';')[0];
    const text = await response.text();
    return { status: response.status, data: text ? JSON.parse(text) : null, set };
  };
}

const wrong = (code) => (code === '000000' ? '111111' : '000000');

async function signUp(call, email, password = 'long-enough') {
  const { status, data } = await call('POST', '/auth/register', { name: 'ტესტი', email, password });
  assert.equal(status, 202);
  return { signup: data.signup, code: codes.get(data.email) };
}

async function member(email) {
  const call = client();
  assert.equal((await call('POST', '/auth/register/verify', await signUp(call, email))).status, 201);
  return call;
}

// Each test has its own user, so they can run side by side. A distant database makes that worthwhile.
describe('api', { concurrency: 8 }, () => {
  test('register, log out, log in', async () => {
    const call = client();
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('POST', '/auth/register', { name: 'ა', email: 'a@example.com', password: 'short' })).status, 400);
    const started = await signUp(call, 'A@Example.com');
    assert.equal((await call('GET', '/auth/me')).status, 401);
    const created = await call('POST', '/auth/register/verify', started);
    assert.equal(created.status, 201);
    assert.match(created.set, /HttpOnly/);
    assert.equal((await client()('POST', '/auth/register', { name: 'ბ', email: 'a@example.com', password: 'long-enough' })).status, 409);
    assert.equal((await call('POST', '/auth/logout')).status, 204);
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('POST', '/auth/login', { email: 'a@example.com', password: 'wrong-password' })).status, 401);
    assert.equal((await call('POST', '/auth/login', { email: 'nobody@example.com', password: 'long-enough' })).status, 401);
    assert.equal((await call('POST', '/auth/login', { email: 'a@example.com', password: 'long-enough' })).status, 200);
    assert.deepEqual((await call('GET', '/auth/me')).data, { name: 'ტესტი', email: 'a@example.com' });
  });

  test('a session ends after 15 idle minutes, and 7 days at most', async () => {
    const call = await member('idle@example.com');
    const minutes = (n) => new Date(Date.now() + n * 60 * 1000);
    const { _id: userId } = await db.collection('users').findOne({ email: 'idle@example.com' });
    const change = (fields) => db.collection('sessions').updateOne({ userId }, { $set: fields });
    const me = async () => (await call('GET', '/auth/me')).status;

    await change({ expiresAt: minutes(1) });
    assert.equal(await me(), 200);
    const { expiresAt } = await db.collection('sessions').findOne({ userId });
    assert.ok(expiresAt > minutes(14) && expiresAt <= minutes(15), 'a request extends the session');

    await change({ startedAt: minutes(-7 * 24 * 60 - 1) });
    assert.equal(await me(), 401);
    await change({ startedAt: new Date(), expiresAt: minutes(-0.01) });
    assert.equal(await me(), 401);
  });

  test('no account without the right code', async () => {
    const call = client();
    const email = 'code@example.com';
    const verify = async (body) => (await call('POST', '/auth/register/verify', body)).status;
    const first = await signUp(call, email);
    assert.equal(await verify({ signup: first.signup, code: { $ne: '' } }), 400);
    assert.equal(await verify({ signup: { $ne: '' }, code: first.code }), 410);
    const guesses = await Promise.all(Array.from({ length: 8 }, () => verify({ signup: first.signup, code: wrong(first.code) })));
    assert.equal(guesses.filter((status) => status === 400).length, 3);
    assert.equal(await verify(first), 410, 'the right code comes too late');

    const old = await signUp(call, email);
    await db.collection('signups').updateOne({ _id: old.signup }, { $set: { createdAt: new Date(Date.now() - 11 * 60 * 1000) } });
    assert.equal(await verify(old), 410);
    assert.equal(await db.collection('users').countDocuments({ email }), 0);

    const { status, data } = await call('POST', '/auth/register/resend', { signup: old.signup });
    assert.equal(status, 202);
    assert.notEqual(data.signup, old.signup);
    assert.equal(await verify({ signup: data.signup, code: wrong(codes.get(email)) }), 400);
    assert.equal((await call('POST', '/auth/register/resend', { signup: { $ne: '' } })).status, 410);

    // Someone else starting with the same address does not get their password in.
    const mine = await signUp(call, email, 'my-own-password');
    const theirs = await signUp(client(), email, 'their-password');
    if (mine.code !== theirs.code) assert.equal(await verify({ signup: mine.signup, code: theirs.code }), 400);
    assert.equal(await verify(mine), 201);
    assert.equal(await verify(theirs), 410);
    assert.equal((await client()('POST', '/auth/login', { email, password: 'their-password' })).status, 401);
  });

  test('codes are limited per address, and a failed email leaves nothing behind', async () => {
    const call = client();
    const register = async (email) => (await call('POST', '/auth/register', { name: 'ა', email, password: 'long-enough' })).status;
    const statuses = await Promise.all(Array.from({ length: 5 }, () => register('many@example.com')));
    assert.deepEqual(statuses, Array(5).fill(202));
    assert.equal(await register('many@example.com'), 429);
    const { _id } = await db.collection('signups').findOne({ email: 'many@example.com' });
    assert.equal((await call('POST', '/auth/register/resend', { signup: _id })).status, 429);
    assert.equal(await register('unreachable@example.com'), 502);
    assert.equal(await db.collection('signups').countDocuments({ email: 'unreachable@example.com' }), 0);
  });

  test('every sample can be analysed and beats the baseline', async () => {
    const call = await member('samples@example.com');
    const { data: list } = await call('GET', '/datasets');
    assert.equal(list.length, 3);
    assert.equal(list[0].name, 'სტუდენტების შედეგები');
    for (const { id, target } of list) {
      const { data } = await call('GET', `/datasets/${id}/analysis`);
      assert.equal(data.target, target);
      const features = data.columns.filter((c) => !c.leak && c.type !== 'text').map((c) => c.name);
      for (const method of ['linear', 'tree', 'neighbours']) {
        const { status, data: model } = await call('POST', `/datasets/${id}/models`, { target, features, method });
        assert.equal(status, 201);
        const { kind, accuracy, error, baseline } = model.result;
        assert.ok(kind === 'classification' ? accuracy > baseline : error < baseline, `${target} ${method}`);
      }
    }
    assert.equal((await call('GET', '/models')).data.length, 9);
  });

  test('the students sample excludes the score, which decides the result', async () => {
    const call = await member('leak@example.com');
    const { data: [{ id }] } = await call('GET', '/datasets');
    const { data } = await call('GET', `/datasets/${id}/analysis`);
    assert.deepEqual(data.columns.filter((c) => c.leak).map((c) => c.name), ['ქულა']);
  });

  test('upload, page through, delete', async () => {
    const call = await member('upload@example.com');
    const csv = 'x,y,label\n' + Array.from({ length: 50 }, (_, i) => `${i},${i * 2},${i % 2 ? 'a' : 'b'}`).join('\n');
    const { status, data } = await call('POST', `/datasets?name=${encodeURIComponent('ჩემი.csv')}`, csv, 'text/csv');
    assert.equal(status, 201);
    const dataset = (await call('GET', `/datasets/${data.id}`)).data;
    assert.equal(dataset.name, 'ჩემი');
    assert.equal(dataset.target, 'label');
    const page = (await call('GET', `/datasets/${data.id}/rows?offset=48&limit=10`)).data;
    assert.deepEqual(page, { rows: [[48, 96, 'b'], [49, 98, 'a']], total: 50 });
    assert.equal((await call('GET', '/datasets')).data[0].id, data.id);
    assert.equal((await call('DELETE', `/datasets/${data.id}`)).status, 204);
    assert.equal((await call('GET', `/datasets/${data.id}`)).status, 404);
    assert.equal(await db.collection('rows').countDocuments({ datasetId: new ObjectId(data.id) }), 0);
  });

  test('a login with a query object instead of text does not get in', async () => {
    await member('inject@example.com');
    const answer = await client()('POST', '/auth/login', { email: { $gt: '' }, password: { $gt: '' } });
    assert.equal(answer.status, 401);
  });

  test('a malformed id looks like a missing table', async () => {
    const call = await member('ids@example.com');
    for (const id of ['1', 'x'.repeat(24), 'undefined']) assert.equal((await call('GET', `/datasets/${id}`)).status, 404);
  });

  test('bad uploads are refused with a message', async () => {
    const call = await member('bad@example.com');
    for (const [body, status] of [['', 400], ['a,b\n1,2', 400], [Buffer.from([0xff, 0xfe, 0x00]), 400], ['x'.repeat(4 * 1024 * 1024 + 1), 413]]) {
      const answer = await call('POST', '/datasets', body, 'text/csv');
      assert.equal(answer.status, status);
      assert.ok(answer.data.error);
    }
  });

  test("another user's tables and models are out of reach", async () => {
    const owner = await member('owner@example.com');
    const stranger = await member('stranger@example.com');
    const { data: [{ id, target }] } = await owner('GET', '/datasets');
    const { data: model } = await owner('POST', `/datasets/${id}/models`, { target, features: ['ძილის საათი'], method: 'tree' });
    for (const [method, path] of [['GET', ''], ['GET', '/rows'], ['GET', '/analysis'], ['DELETE', ''], ['POST', '/models']]) {
      assert.equal((await stranger(method, `/datasets/${id}${path}`)).status, 404, `${method} ${path}`);
    }
    assert.equal((await stranger('DELETE', `/models/${model.id}`)).status, 404);
    assert.equal((await stranger('GET', '/models')).data.length, 0);
    assert.equal((await owner('GET', `/datasets/${id}`)).status, 200);
  });
});
