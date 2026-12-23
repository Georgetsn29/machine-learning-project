import type { Method, Result } from './api';

// Georgian style: 1 234,5
export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined) return '—';
  const precision = value !== 0 && Math.abs(value) < 0.1 ? 3 : digits;
  const [whole, fraction] = Math.abs(value).toFixed(precision).split('.');
  const tail = fraction?.replace(/0+$/, '');
  const grouped = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+$)/g, '\u00a0') : whole;
  return (value < 0 ? '−' : '') + grouped + (tail ? `,${tail}` : '');
}

export const formatPercent = (share: number) => `${Math.round(share * 100)}%`;

export function formatDate(time: number): string {
  const date = new Date(time);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}.${date.getFullYear()}`;
}

export function methodName(method: Method, kind: Result['kind']): string {
  if (method === 'tree') return 'გადაწყვეტილების ხე';
  if (method === 'neighbours') return 'k უახლოესი მეზობელი';
  return kind === 'classification' ? 'ლოგისტიკური რეგრესია' : 'წრფივი რეგრესია';
}
