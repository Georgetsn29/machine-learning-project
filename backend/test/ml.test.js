import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { connectMl } from '../src/ml.js';
import { startMl } from './start-ml.js';

const table = {
  columns: [{ name: 'სიგრძე', type: 'number' }, { name: 'ხილი', type: 'category' }],
  rows: Array.from({ length: 40 }, (_, i) => [i % 7 ? i : null, i < 20 ? 'ატამი' : 'ქლიავი']),
};
let service;
before(async () => { service = await startMl(); });
after(() => service?.stop());

test('answers tasks and passes on refusals', async () => {
  const run = connectMl({ url: service.url });
  assert.deepEqual(await run('targets', table), ['სიგრძე', 'ხილი']);
  assert.deepEqual((await run('analyse', table, { target: 'ხილი' })).classes, [{ value: 'ატამი', count: 20 }, { value: 'ქლიავი', count: 20 }]);
  await assert.rejects(run('analyse', table, { target: 'არ არსებობს' }), { status: 400 });
});

test('a slow or missing service gives a message, not a crash', async () => {
  await assert.rejects(connectMl({ url: service.url, timeout: 1 })('targets', table), { status: 503 });
  await assert.rejects(connectMl({ url: 'http://127.0.0.1:1' })('targets', table), { status: 503 });
});
