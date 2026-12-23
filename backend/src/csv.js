import { parse } from 'csv-parse/sync';
import { HttpError } from './errors.js';

const MAX_ROWS = 20_000;
const MAX_COLUMNS = 60;
const MAX_CATEGORIES = 20;
const EMPTY = new Set(['', 'na', 'n/a', 'nan', 'null', '-']);

// Excel with Georgian settings separates cells with ";" and writes 3,5 instead of 3.5.
function detectDelimiter(text) {
  const header = text.split(/\r?\n/, 1)[0];
  const count = (char) => header.split(char).length;
  return [',', ';', '\t'].reduce((best, char) => (count(char) > count(best) ? char : best));
}

function toNumber(cell, decimalComma) {
  const text = decimalComma ? cell.replace(',', '.') : cell;
  return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text) ? Number(text) : NaN;
}

export function parseCsv(text) {
  const delimiter = detectDelimiter(text.replace(/^\uFEFF/, ''));
  let records;
  try {
    records = parse(text, { bom: true, delimiter, trim: true, skip_empty_lines: true, relax_column_count: true });
  } catch {
    throw new HttpError(400, 'ფაილი ვერ წავიკითხე. შეამოწმე, რომ CSV ფორმატშია.');
  }

  const [header, ...body] = records;
  if (!header || header.length < 2) throw new HttpError(400, 'ცხრილში მინიმუმ ორი სვეტი უნდა იყოს.');
  if (header.length > MAX_COLUMNS) throw new HttpError(400, `ცხრილში მაქსიმუმ ${MAX_COLUMNS} სვეტი შეიძლება იყოს.`);
  if (body.length < 10) throw new HttpError(400, 'ცხრილში მინიმუმ 10 სტრიქონი უნდა იყოს.');
  if (body.length > MAX_ROWS) throw new HttpError(400, `ცხრილში მაქსიმუმ ${MAX_ROWS} სტრიქონი შეიძლება იყოს.`);

  const names = [];
  header.forEach((cell, i) => {
    const base = cell || `სვეტი ${i + 1}`;
    let name = base;
    for (let n = 2; names.includes(name); n++) name = `${base} (${n})`;
    names.push(name);
  });
  return buildTable(names, body, delimiter === ';');
}

// Returns { columns: [{ name, type }], rows: [[...]] }; an empty cell is null.
// type: number, category (few different values) or text (names, notes, ids).
export function buildTable(names, body, decimalComma = false) {
  const rows = body.map(() => new Array(names.length));
  const columns = names.map((name, c) => {
    const cells = body.map((row) => {
      const cell = String(row[c] ?? '');
      return EMPTY.has(cell.toLowerCase()) ? null : cell;
    });
    const filled = cells.filter((cell) => cell !== null);
    const numeric = filled.length > 0 && filled.every((cell) => Number.isFinite(toNumber(cell, decimalComma)));
    cells.forEach((cell, r) => {
      rows[r][c] = cell !== null && numeric ? toNumber(cell, decimalComma) : cell;
    });
    const type = numeric ? 'number' : new Set(filled).size <= MAX_CATEGORIES ? 'category' : 'text';
    return { name, type };
  });
  return { columns, rows };
}
