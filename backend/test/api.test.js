import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { ObjectId } from 'mongodb';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import { connectMl } from '../src/ml.js';
import { startMl } from './start-ml.js';

// Needs a running MongoDB; works in its own temporary database and removes it at the end.
let service, server, base, mongo, db;
before(async () => {
  service = await startMl();
  ({ client: mongo, db } = await openDatabase({ url: process.env.MONGODB_URL, name: `ml_project_test_${process.pid}` }));
  server = createApp(db, connectMl({ url: service.url })).listen(0, '127.0.0.1');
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

async function member(email) {
  const call = client();
  const answer = await call('POST', '/auth/register', { name: 'ტესტი', email, password: 'long-enough' });
  assert.equal(answer.status, 201);
  return call;
}

// Each test has its own user, so they can run side by side. A distant database makes that worthwhile.
describe('api', { concurrency: 4 }, () => {
  test('register, log out, log in', async () => {
    const call = client();
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('POST', '/auth/register', { name: 'ა', email: 'a@example.com', password: 'short' })).status, 400);
    const created = await call('POST', '/auth/register', { name: 'ა', email: 'A@Example.com', password: 'long-enough' });
    assert.equal(created.status, 201);
    assert.match(created.set, /HttpOnly/);
    assert.equal((await client()('POST', '/auth/register', { name: 'ბ', email: 'a@example.com', password: 'long-enough' })).status, 409);
    assert.equal((await call('POST', '/auth/logout')).status, 204);
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('POST', '/auth/login', { email: 'a@example.com', password: 'wrong-password' })).status, 401);
    assert.equal((await call('POST', '/auth/login', { email: 'nobody@example.com', password: 'long-enough' })).status, 401);
    assert.equal((await call('POST', '/auth/login', { email: 'a@example.com', password: 'long-enough' })).status, 200);
    assert.deepEqual((await call('GET', '/auth/me')).data, { name: 'ა', email: 'a@example.com' });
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
