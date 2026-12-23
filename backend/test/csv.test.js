import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCsv } from '../src/csv.js';

const body = (line) => Array.from({ length: 12 }, (_, i) => line(i)).join('\n');

test('reads numbers, categories and empty cells', () => {
  const { columns, rows } = parseCsv('\uFEFFa,b\n' + body((i) => `${i === 3 ? '' : i},${i % 2 ? 'კი' : 'არა'}`));
  assert.deepEqual(columns, [{ name: 'a', type: 'number' }, { name: 'b', type: 'category' }]);
  assert.deepEqual(rows[3], [null, 'კი']);
  assert.equal(rows.length, 12);
});

test('reads the Excel format with semicolons and decimal commas', () => {
  const { rows } = parseCsv('a;b\n' + body((i) => `${i},5;x`));
  assert.equal(rows[2][0], 2.5);
});

test('makes repeated and empty column names unique', () => {
  const { columns } = parseCsv('a,a,\n' + body((i) => `${i},${i},${i}`));
  assert.deepEqual(columns.map((c) => c.name), ['a', 'a (2)', 'სვეტი 3']);
});

test('many different texts become a text column', () => {
  const { columns } = parseCsv('id,v\n' + Array.from({ length: 30 }, (_, i) => `name${i},${i}`).join('\n'));
  assert.equal(columns[0].type, 'text');
});

test('rejects files that are too small or broken', () => {
  assert.throws(() => parseCsv('a,b\n1,2'), { status: 400 });
  assert.throws(() => parseCsv('one\n1\n2'), { status: 400 });
  assert.throws(() => parseCsv(''), { status: 400 });
  assert.throws(() => parseCsv('a,b\n"1,2\n3,4'), { status: 400 });
});
