'use client';

import { useCallback, useEffect, useState } from 'react';

export type User = { name: string; email: string };
export type Cell = string | number | null;
export type ColumnType = 'number' | 'category' | 'text';
export type Icon = 'notebook' | 'house' | 'weather' | 'sheet';

export type Dataset = {
  id: string;
  name: string;
  about: string;
  icon: Icon;
  sample: boolean;
  target: string | null;
  rowCount: number;
  columns: { name: string; type: ColumnType }[];
  createdAt: number;
  openedAt: number | null;
};

export type AnalysedColumn = {
  name: string;
  type: ColumnType;
  missing: number;
  leak: boolean;
  distinct?: number;
  mean?: number;
  min?: number;
  max?: number;
  histogram?: number[];
  groupMeans?: (number | null)[];
  strength?: number;
};

export type Chart = { x: string; y: string; points: [number, number, number][] };
export type ClassCount = { value: string | number; count: number };

export type Analysis = {
  target: string;
  kind: 'classification' | 'regression';
  classes: ClassCount[];
  columns: AnalysedColumn[];
  chart: Chart | null;
};

type Importance = { name: string; drop: number }[];
export type Result = { trainCount: number; testCount: number; baseline: number; importance: Importance } & (
  | { kind: 'classification'; accuracy: number; classes: (string | number)[]; confusion: number[][] }
  | { kind: 'regression'; error: number; r2: number | null }
);

export type Method = 'linear' | 'tree' | 'neighbours';
export type Model = { id: string; target: string; method: Method; features: string[]; result: Result; createdAt: number };
export type ListedModel = Model & { datasetId: string; datasetName: string; icon: Icon };

const OFFLINE = 'სერვერს ვერ დავუკავშირდი. შეამოწმე, რომ backend ჩართულია.';

export async function api<T = null>(path: string, options: { method?: string; json?: unknown; file?: File } = {}): Promise<T> {
  const { method = 'GET', json, file } = options;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: json ? { 'content-type': 'application/json' } : file ? { 'content-type': 'text/csv' } : undefined,
      body: json ? JSON.stringify(json) : file,
    });
  } catch {
    throw new Error(OFFLINE);
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return data;
  if (response.status === 401 && !path.startsWith('/auth/log') && !path.startsWith('/auth/reg')) window.location.assign('/login');
  throw new Error(data?.error ?? OFFLINE);
}

export async function logOut(next = '/login') {
  await api('/auth/logout', { method: 'POST' }).catch(() => {});
  window.location.assign(next);
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : OFFLINE);

// Loads data for a page. While a new path loads, the previous data stays on screen.
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) return;
    let current = true;
    api<T>(path).then(
      (result) => { if (current) { setData(result); setError(''); } },
      (reason) => { if (current) setError(messageOf(reason)); },
    );
    return () => { current = false; };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, reload };
}
