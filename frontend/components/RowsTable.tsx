'use client';

import { useEffect, useState } from 'react';
import { api, messageOf, type Cell, type Dataset } from '@/lib/api';
import { formatNumber } from '@/lib/format';

const FIRST = 6;
const MORE = 100;

export function RowsTable({ dataset }: { dataset: Dataset }) {
  const [rows, setRows] = useState<Cell[][]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const left = dataset.rowCount - rows.length;

  const load = (offset: number, limit: number) => api<{ rows: Cell[][] }>(`/datasets/${dataset.id}/rows?offset=${offset}&limit=${limit}`);

  useEffect(() => {
    let current = true;
    load(0, FIRST).then((page) => current && setRows(page.rows), (reason) => current && setError(messageOf(reason)));
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset.id]);

  async function more() {
    setBusy(true);
    try {
      const page = await load(rows.length, MORE);
      setRows((shown) => [...shown, ...page.rows]);
      setError('');
    } catch (reason) {
      setError(messageOf(reason));
    }
    setBusy(false);
  }

  const side = (c: number) => (dataset.columns[c].type === 'number' ? 'right' : undefined);
  return (
    <section className="stack">
      <h2>ცხრილის სტრიქონები</h2>
      <div className="table-scroll">
        <table style={{ minWidth: dataset.columns.length * 120 }}>
          <thead><tr>{dataset.columns.map((column, c) => <th key={column.name} scope="col" className={side(c)}>{column.name}</th>)}</tr></thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>{row.map((cell, c) => <td key={c} className={side(c)}>{typeof cell === 'number' ? formatNumber(cell, 3) : cell ?? '—'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="error" role="alert">{error}</p>
      {rows.length > 0 && left > 0 && (
        <button className="text-button" onClick={more} disabled={busy}>კიდევ {Math.min(left, MORE)} სტრიქონის ნახვა (სულ {formatNumber(dataset.rowCount)})</button>
      )}
    </section>
  );
}
