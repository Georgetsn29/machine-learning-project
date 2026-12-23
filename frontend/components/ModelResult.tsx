import type { Model } from '@/lib/api';
import { formatNumber, formatPercent } from '@/lib/format';

// Large amounts read better without decimals: 9671, but 1,24.
const amount = (value: number) => formatNumber(value, Math.abs(value) >= 100 ? 0 : 2);

export function resultTitle({ result }: Pick<Model, 'result'>) {
  if (result.kind === 'regression') return `საშუალოდ ${amount(result.error)}-ით ცდება`;
  return `${formatNumber(result.testCount)}-დან ${formatNumber(Math.round(result.accuracy * result.testCount))} სწორად გამოიცნო (${formatPercent(result.accuracy)})`;
}

export function resultBaseline({ result }: Pick<Model, 'result'>) {
  if (result.kind === 'regression') {
    return `ყოველთვის საშუალო რიცხვი რომ ეთქვა, ${amount(result.baseline)}-ით შეცდებოდა.${result.r2 === null ? '' : ` R² = ${formatNumber(result.r2, 2)}.`}`;
  }
  return `ყოველთვის ყველაზე ხშირი პასუხი რომ ეთქვა, ${formatPercent(result.baseline)} გამოუვიდოდა.`;
}

function withoutIt(drop: number, kind: Model['result']['kind']) {
  if (drop <= 0) return 'მის გარეშეც იგივე შედეგი ექნებოდა';
  return kind === 'classification' ? `მის გარეშე ${formatNumber(drop * 100)} პუნქტით ნაკლებს გამოიცნობდა` : `მის გარეშე ${amount(drop)}-ით მეტად შეცდებოდა`;
}

export function ModelResult({ model }: { model: Model }) {
  const { result } = model;
  const top = Math.max(...result.importance.map((column) => column.drop));
  return (
    <>
      <div className="stack">
        <h3>{resultTitle(model)}</h3>
        <p>{resultBaseline(model)}</p>
      </div>
      <div className="result-details">
        {result.kind === 'classification' && (
          <div style={result.classes.length > 3 ? { gridColumn: '1 / -1' } : undefined}>
            <h4>სად სწორად თქვა და სად შეცდა</h4>
            <div className="table-scroll">
              <table>
                <thead><tr><th scope="col">სინამდვილეში</th>{result.classes.map((name) => <th key={name} scope="col" className="right">თქვა: {name}</th>)}</tr></thead>
                <tbody>
                  {result.confusion.map((row, real) => (
                    <tr key={result.classes[real]}>
                      <th scope="row">{result.classes[real]}</th>
                      {row.map((count, guess) => <td key={guess} className={real === guess ? 'right right-guess' : 'right'}>{count}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <div>
          <h4>რომელ სვეტს დაეყრდნო</h4>
          {top > 0 ? (
            <ul className="bars">
              {result.importance.map(({ name, drop }) => (
                <li key={name}>
                  {name}: <span className="muted">{withoutIt(drop, result.kind)}</span>
                  <div className="bar" style={{ width: `${(Math.max(0, drop) / top) * 100}%` }} />
                </li>
              ))}
            </ul>
          ) : <p className="muted">არცერთ სვეტს შედეგი შესამჩნევად არ შეუცვლია.</p>}
        </div>
      </div>
    </>
  );
}
