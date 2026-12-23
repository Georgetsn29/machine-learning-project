'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Picture } from '@/components/art';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { resultBaseline, resultTitle } from '@/components/ModelResult';
import { api, useApi, type ListedModel } from '@/lib/api';
import { formatDate, methodName } from '@/lib/format';

export default function ModelsPage() {
  const { data: models, error, reload } = useApi<ListedModel[]>('/models');
  const [deleting, setDeleting] = useState<ListedModel | null>(null);
  if (!models) return <p className={error ? 'error' : 'muted'}>{error || 'იტვირთება…'}</p>;

  async function remove() {
    await api(`/models/${deleting!.id}`, { method: 'DELETE' });
    setDeleting(null);
    reload();
  }

  return (
    <section>
      <h1>მოდელები</h1>
      {!models.length && <p>ჯერ არაფერი გაგიწვრთნია. <Link href="/datasets">აირჩიე ცხრილი</Link> და სცადე.</p>}
      <ul className="list">
        {models.map((model) => (
          <li key={model.id}>
            <Picture name={model.icon} size={72} />
            <div className="list-text">
              <h3>{resultTitle(model)}</h3>
              <p className="list-about">{methodName(model.method, model.result.kind)} გამოიცნობს სვეტს „{model.target}“. {resultBaseline(model)}</p>
              <p className="small muted">სვეტები: {model.features.join(', ')}</p>
              <p className="small muted"><Link href={`/datasets/${model.datasetId}`}>{model.datasetName}</Link>, {formatDate(model.createdAt)}</p>
            </div>
            <button className="text-button" onClick={() => setDeleting(model)} aria-label={`წაშლა: ${resultTitle(model)}`}>წაშლა</button>
          </li>
        ))}
      </ul>
      {deleting && <ConfirmDialog title="წავშალო ეს მოდელი?" text="ცხრილი დარჩება, მხოლოდ მოდელის შედეგი წაიშლება." confirm="წაშლა" onConfirm={remove} onClose={() => setDeleting(null)} />}
    </section>
  );
}
