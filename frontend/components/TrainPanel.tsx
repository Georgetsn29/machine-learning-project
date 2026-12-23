'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { api, messageOf, type Analysis, type Method, type Model } from '@/lib/api';
import { formatNumber, methodName } from '@/lib/format';
import { WhichFruit } from './art';
import { ModelResult } from './ModelResult';

const MAX_FEATURES = 20;
const METHODS: Method[] = ['linear', 'tree', 'neighbours'];

type Props = { datasetId: string; analysis: Analysis; targets: string[]; onTarget: (name: string) => void };

export function TrainPanel({ datasetId, analysis, targets, onTarget }: Props) {
  const usable = analysis.columns.filter((column) => column.type !== 'text');
  const leaks = usable.filter((column) => column.leak).map((column) => `„${column.name}“`);
  const [features, setFeatures] = useState(() => usable.filter((column) => !column.leak).slice(0, MAX_FEATURES).map((column) => column.name));
  const [method, setMethod] = useState<Method>('linear');
  const [model, setModel] = useState<Model | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const toggle = (name: string) => setFeatures((list) => (list.includes(name) ? list.filter((f) => f !== name) : [...list, name]));

  async function train(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setModel(await api<Model>(`/datasets/${datasetId}/models`, { method: 'POST', json: { target: analysis.target, features, method } }));
    } catch (reason) {
      setError(messageOf(reason));
    }
    setBusy(false);
  }

  return (
    <section className="train">
      <div className="train-title"><WhichFruit /><h2>ახლა მოდელმა სცადოს</h2></div>
      <form className="train-form" onSubmit={train}>
        <label className="field">
          <span className="serif">გამოიცნოს</span>
          <select value={analysis.target} onChange={(event) => onTarget(event.target.value)}>
            {targets.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <fieldset>
          <legend>ამ სვეტებით</legend>
          {usable.map(({ name }) => (
            <label key={name} className="check"><input type="checkbox" checked={features.includes(name)} onChange={() => toggle(name)} />{name}</label>
          ))}
          {leaks.length > 0 && <p className="small">{leaks.join(', ')} მოუნიშნავი დავტოვე: პასუხს თითქმის ზუსტად ამხელს და მოდელს გამოსაცნობი აღარაფერი დარჩება.</p>}
        </fieldset>
        <div className="stack">
          <label className="field">
            <span className="serif">ამ მეთოდით</span>
            <select value={method} onChange={(event) => setMethod(event.target.value as Method)}>
              {METHODS.map((key) => <option key={key} value={key}>{methodName(key, analysis.kind)}</option>)}
            </select>
          </label>
          <button className="button" disabled={busy}>{busy ? 'სწავლობს…' : 'მოდელის გაწვრთნა'}</button>
          <p className="error" role="alert">{error}</p>
          <p className="small">სტრიქონების 80%-ზე ისწავლის, დანარჩენ 20%-ზე შემოწმდება.</p>
        </div>
      </form>
      <div aria-live="polite">
        {model && (
          <div className="result">
            <p className="small">{methodName(model.method, model.result.kind)}, {formatNumber(model.result.trainCount)} სტრიქონზე ნასწავლი</p>
            <ModelResult model={model} />
            <Link href="/models">ყველა მოდელის შედარება</Link>
          </div>
        )}
      </div>
    </section>
  );
}
