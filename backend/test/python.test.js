import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { startPython } from '../src/python.js';

const table = {
  columns: [{ name: 'სიგრძე', type: 'number' }, { name: 'ხილი', type: 'category' }],
  rows: Array.from({ length: 40 }, (_, i) => [i % 7 ? i : null, i < 20 ? 'ატამი' : 'ქლიავი']),
};

test('answers tasks sent at the same time, refuses bad ones, starts again after it stops', async () => {
  const python = startPython();
  try {
    const [targets, analysis, refused, crashed] = await Promise.allSettled([
      python.run('targets', table),
      python.run('analyse', table, { target: 'ხილი' }),
      python.run('analyse', table, { target: 'არ არსებობს' }),
      python.run('no such command', table),
    ]);
    assert.deepEqual(targets.value, ['სიგრძე', 'ხილი']);
    assert.deepEqual(analysis.value.classes, [{ value: 'ატამი', count: 20 }, { value: 'ქლიავი', count: 20 }]);
    assert.equal(refused.reason.status, 400);
    assert.equal(crashed.status, 'rejected');

    python.close();
    await setTimeout(500);
    assert.equal((await python.run('targets', table)).length, 2);
  } finally {
    python.close();
  }
});

test('a missing Python gives an error, not a crash', async () => {
  await assert.rejects(startPython({ python: 'no-such-python' }).run('targets', table), /npm run setup/);
});

test('a task that takes too long is stopped with a message', async () => {
  await assert.rejects(startPython({ timeout: 1 }).run('targets', table), { status: 503 });
});
