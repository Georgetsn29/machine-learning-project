import type { Analysis, Chart, ClassCount } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import { Fruit, Pencil } from './art';

// Each group has its own color and its own shape, so color is never the only clue.
const STYLES = [
  { fill: '#A5B1DC', stroke: '#4A5B99' },
  { fill: '#F7BFA2', stroke: '#B9502F' },
  { fill: '#B5D9CB', stroke: '#2E8B6B' },
  { fill: '#EBCBE3', stroke: '#C46BB0' },
];
const LAST = STYLES.length - 1;

export function Mark({ group, x, y, size = 5.5, title }: { group: number; x: number; y: number; size?: number; title?: string }) {
  const style = { ...STYLES[Math.min(group, LAST)], strokeWidth: 1.5, strokeLinejoin: 'round' as const };
  const label = title && <title>{title}</title>;
  if (group === 0) return <circle cx={x} cy={y} r={size} {...style}>{label}</circle>;
  if (group === 1) return <path d={`M${x} ${y - size * 1.2}l${size * 1.2} ${size * 2.1}h${-size * 2.4}z`} {...style}>{label}</path>;
  if (group === 2) return <path d={`M${x - size * 0.9} ${y - size * 0.9}h${size * 1.8}v${size * 1.8}h${-size * 1.8}z`} {...style}>{label}</path>;
  return <path d={`M${x} ${y - size * 1.3}l${size * 1.3} ${size * 1.3}l${-size * 1.3} ${size * 1.3}l${-size * 1.3} ${-size * 1.3}z`} {...style}>{label}</path>;
}

export const Symbol = ({ group }: { group: number }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" style={{ flex: 'none' }} aria-hidden="true"><Mark group={group} x={8} y={8} /></svg>
);

// There are four symbols; when there are more groups, the rare ones share the last.
export function legendOf(classes: ClassCount[]) {
  if (classes.length <= STYLES.length) return classes.map(({ value, count }) => ({ name: String(value), count }));
  const rest = classes.slice(LAST).reduce((sum, c) => sum + c.count, 0);
  return [...classes.slice(0, LAST).map(({ value, count }) => ({ name: String(value), count })), { name: 'დანარჩენი', count: rest }];
}

export function Legend({ classes, counts = false }: { classes: ClassCount[]; counts?: boolean }) {
  return (
    <ul className="legend">
      {legendOf(classes).map(({ name, count }, group) => (
        <li key={name}><Symbol group={group} />{name}{counts && `: ${formatNumber(count)}`}</li>
      ))}
    </ul>
  );
}

function scaleFor(values: number[], from: number, to: number) {
  const min = Math.min(...values), max = Math.max(...values);
  const rough = (max - min || Math.abs(max) || 1) / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough;
  const first = Math.floor(min / step), last = Math.max(first + 1, Math.ceil(max / step));
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
  const at = (value: number) => from + ((value - first * step) / ((last - first) * step)) * (to - from);
  return { ticks, at };
}

export function Scatter({ chart, classes }: { chart: Chart; classes: ClassCount[] }) {
  if (!chart.points.length) return <p className="muted">ამ ორ სვეტში ერთად შევსებული სტრიქონი არ არის.</p>;
  const x = scaleFor(chart.points.map((p) => p[0]), 62, 628);
  const y = scaleFor(chart.points.map((p) => p[1]), 316, 14);
  return (
    <svg viewBox="0 0 640 344" role="img" aria-label={`გრაფიკი: ჰორიზონტალურად ${chart.x}, ვერტიკალურად ${chart.y}`}>
      <g fontSize="14" fill="#625e70">
        {y.ticks.map((tick) => (
          <g key={tick}>
            <path d={`M62 ${y.at(tick)}H628`} stroke="#e4e1e6" />
            <text x="52" y={y.at(tick) + 5} textAnchor="end">{axisNumber(tick)}</text>
          </g>
        ))}
        {x.ticks.map((tick) => <text key={tick} x={x.at(tick)} y="339" textAnchor="middle">{axisNumber(tick)}</text>)}
      </g>
      {chart.points.map(([px, py, group], i) => (
        <Mark key={i} group={group} x={x.at(px)} y={y.at(py)} title={[classes[group]?.value, `${chart.x}: ${formatNumber(px)}`, `${chart.y}: ${formatNumber(py)}`].filter(Boolean).join('\n')} />
      ))}
    </svg>
  );
}

// Years stay whole (1990); large amounts are shortened so they fit beside the axis.
const axisNumber = (value: number) =>
  Math.abs(value) >= 1e6 ? `${formatNumber(value / 1e6)} მლნ` : Math.abs(value) >= 10_000 ? `${formatNumber(value / 1000)} ათ.` : formatNumber(value, 2);

export function PaperChart({ analysis }: { analysis: Analysis }) {
  const { chart } = analysis;
  if (!chart?.points.length) return null;
  const x = scaleFor(chart.points.map((p) => p[0]), 74, 440);
  const y = scaleFor(chart.points.map((p) => p[1]), 262, 52);
  return (
    <svg viewBox="0 0 500 330" role="img" aria-label={`ფურცელზე დახატული გრაფიკი: ${chart.x} და ${chart.y}`}>
      <path d="M30 30L470 12L486 296L44 318Z" fill="#EBC5C1" />
      <path d="M22 22L464 8L478 288L36 308Z" fill="#FFFFFF" />
      <g transform="rotate(-2 250 160)">
        <path d="M66 44V270H444" fill="none" stroke="#A9A4B4" strokeWidth="1.6" />
        {sample(chart.points, 120).map(([px, py, group], i) => <Mark key={i} group={group} x={x.at(px)} y={y.at(py)} size={5} />)}
        <g fontSize="15" fill="#625e70">
          <text x="66" y="34">{shorten(chart.y)}</text>
          <text x="440" y="292" textAnchor="end">{shorten(chart.x)}</text>
        </g>
      </g>
      <Pencil transform="translate(358 118) scale(1.5)" />
    </svg>
  );
}

export function SmallChart({ analysis }: { analysis: Analysis }) {
  const { chart } = analysis;
  if (!chart?.points.length) return null;
  const x = scaleFor(chart.points.map((p) => p[0]), 6, 162);
  const y = scaleFor(chart.points.map((p) => p[1]), 76, 8);
  return (
    <svg width="168" height="84" viewBox="0 0 168 84" style={{ flex: 'none' }} role="img" aria-label={`${chart.x} და ${chart.y}`}>
      {sample(chart.points, 60).map(([px, py, group], i) => <Mark key={i} group={group} x={x.at(px)} y={y.at(py)} size={3.2} />)}
      <path d="M1 82.5H167" stroke="#A9A4B4" />
    </svg>
  );
}

const shorten = (text: string) => (text.length > 34 ? `${text.slice(0, 33)}…` : text);
const sample = <T,>(items: T[], count: number) =>
  items.length <= count ? items : Array.from({ length: count }, (_, i) => items[Math.floor((i * items.length) / count)]);

// Twenty pieces share the rows in proportion; fruit when there are two groups.
export function Crate({ classes }: { classes: ClassCount[] }) {
  const groups = legendOf(classes);
  const total = groups.reduce((sum, g) => sum + g.count, 0);
  const exact = groups.map((g) => (g.count / total) * 20);
  const pieces = exact.map(Math.floor);
  const order = exact.map((_, i) => i).sort((a, b) => (exact[b] % 1) - (exact[a] % 1));
  for (let i = 0, left = 20 - pieces.reduce((a, b) => a + b, 0); i < left; i++) pieces[order[i]]++;

  const turns = [-8, 6, 12, -4, 9, -12, 3];
  return (
    <svg viewBox="0 0 320 262" role="img" aria-label={groups.map((g) => `${g.name}: ${g.count}`).join(', ')}>
      {pieces.flatMap((count, group) => Array<number>(count).fill(group)).map((group, i) => {
        const x = 32 + (i % 5) * 64, y = 34 + Math.floor(i / 5) * 65;
        return groups.length === 2
          ? <Fruit key={i} kind={group ? 'peach' : 'plum'} x={x} y={y} size={54} turn={turns[i % 7]} />
          : <Mark key={i} group={group} x={x} y={y} size={18} />;
      })}
    </svg>
  );
}

export function Histogram({ bins, label }: { bins: number[]; label: string }) {
  const top = Math.max(...bins);
  return (
    <svg width="144" height="36" viewBox={`0 0 ${bins.length * 9} 36`} preserveAspectRatio="none" role="img" aria-label={`${label}: განაწილება`}>
      {bins.map((count, i) => {
        const height = count ? Math.max(1.5, (count / top) * 35) : 0;
        return <rect key={i} x={i * 9} y={36 - height} width="7.5" height={height} fill="#B3AEBF" />;
      })}
    </svg>
  );
}

export function GroupMeans({ means, min, max, label }: { means: (number | null)[]; min: number; max: number; label: string }) {
  const at = (value: number) => 8 + ((value - min) / (max - min || 1)) * 204;
  // With many groups the last symbol stands for all the rare ones, which have no single mean.
  const own = means.length > STYLES.length ? means.slice(0, LAST) : means;
  const shown = own.map((mean, group) => ({ mean, group })).filter((m): m is { mean: number; group: number } => m.mean !== null);
  const spots = shown.map((m) => at(m.mean));
  return (
    <svg width="220" height="24" viewBox="0 0 220 24" role="img" aria-label={`${label}: ჯგუფების საშუალო ${shown.map((m) => formatNumber(m.mean)).join(', ')}`}>
      <path d="M4 12H216" stroke="#E4E1E6" strokeWidth="2" />
      <path d={`M${Math.min(...spots)} 12H${Math.max(...spots)}`} stroke="#8D889B" strokeWidth="3" />
      {shown.map(({ group }, i) => <Mark key={group} group={group} x={spots[i]} y={12} size={6} />).reverse()}
    </svg>
  );
}
