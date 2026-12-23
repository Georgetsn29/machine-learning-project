import type { Analysis } from '@/lib/api';
import { formatNumber, formatPercent } from '@/lib/format';
import { GroupMeans, Histogram, legendOf } from './chart';

export function ColumnsTable({ analysis: { kind, classes, columns } }: { analysis: Analysis }) {
  const numbers = columns.filter((column) => column.histogram).sort((a, b) => (b.strength ?? 0) - (a.strength ?? 0));
  const others = columns.filter((column) => !column.histogram);
  const groups = kind === 'classification';
  // The means are written out only when every group fits; the drawing always shows them.
  const named = classes.length <= 4 ? legendOf(classes) : [];

  return (
    <section className="stack">
      <h2>{groups ? 'რით განსხვავდება ჯგუფები' : 'რა უკავშირდება პასუხს'}</h2>
      {numbers.length > 0 && (
        <>
          <p>{groups
            ? 'რაც უფრო შორსაა ნიშნები ერთმანეთისგან, მით მეტად ეხმარება ეს სვეტი მოდელს.'
            : 'რაც უფრო დიდია კავშირი, მით მეტად ეხმარება ეს სვეტი მოდელს.'}</p>
          <div className="table-scroll">
            <table style={{ minWidth: 700 + named.length * 90 }}>
              <thead>
                <tr>
                  <th scope="col">სვეტი</th>
                  <th scope="col">ყველა ერთად</th>
                  {groups ? <th scope="col">ჯგუფების საშუალო</th> : <th scope="col" className="right">კავშირი</th>}
                  {groups ? named.map((g) => <th key={g.name} scope="col" className="right">{g.name}</th>) : <th scope="col" className="right">საშუალო</th>}
                  <th scope="col" className="right">უმცირესი</th>
                  <th scope="col" className="right">უდიდესი</th>
                  <th scope="col" className="right">ცარიელი</th>
                </tr>
              </thead>
              <tbody>
                {numbers.map((column) => (
                  <tr key={column.name}>
                    <th scope="row">{column.name}{column.leak && <div className="hint leak">პასუხს თითქმის პირდაპირ ამხელს</div>}</th>
                    <td><Histogram bins={column.histogram!} label={column.name} /></td>
                    {groups
                      ? <td><GroupMeans means={column.groupMeans!} min={column.min!} max={column.max!} label={column.name} /></td>
                      : <td className="right">{formatPercent(column.strength!)}</td>}
                    {groups
                      ? named.map((g, i) => <td key={g.name} className="right">{formatNumber(column.groupMeans![i])}</td>)
                      : <td className="right">{formatNumber(column.mean)}</td>}
                    <td className="right">{formatNumber(column.min)}</td>
                    <td className="right">{formatNumber(column.max)}</td>
                    <td className="right">{formatNumber(column.missing)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {others.length > 0 && (
        <p className="muted">
          ტექსტური სვეტები: {others.map((column) => `${column.name} (${formatNumber(column.distinct ?? 0)} განსხვავებული${column.missing ? `, ${formatNumber(column.missing)} ცარიელი` : ''})`).join(', ')}.
        </p>
      )}
    </section>
  );
}
