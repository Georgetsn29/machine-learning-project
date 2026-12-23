'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Picture } from '@/components/art';
import { PaperChart, SmallChart } from '@/components/chart';
import { Upload } from '@/components/Upload';
import { api, messageOf, useApi, type Analysis, type Dataset } from '@/lib/api';
import { formatDate, formatNumber } from '@/lib/format';

const sizeOf = (dataset: Dataset) => `${formatNumber(dataset.rowCount)} სტრიქონი, ${dataset.columns.length} სვეტი`;
const aboutOf = (dataset: Dataset) => {
  if (dataset.about) return dataset.about;
  const names = dataset.columns.slice(0, 4).map((column) => column.name).join(', ');
  return `სვეტები: ${names}${dataset.columns.length > 4 ? ' და სხვა' : ''}`;
};

export default function DatasetsPage() {
  const { data: datasets, error, reload } = useApi<Dataset[]>('/datasets');
  if (!datasets) return <p className={error ? 'error' : 'muted'}>{error || 'იტვირთება…'}</p>;
  const [first, ...rest] = datasets;

  return (
    <>
      <div className="stack">
        <h1>მონაცემები</h1>
        {first && <Featured key={first.id} dataset={first} />}
      </div>
      <div className="columns">
        <section className="columns-main">
          {first ? <h2>დანარჩენი ცხრილები</h2> : <h2>ჯერ არცერთი ცხრილი არ გაქვს</h2>}
          <ul className="list">{rest.map((dataset) => <Row key={dataset.id} dataset={dataset} />)}</ul>
          {!rest.length && <Samples onAdded={reload} />}
          {datasets.some((dataset) => dataset.sample) && <p className="small muted">სანიმუშო ცხრილებში რიცხვები მოგონილია.</p>}
        </section>
        <Upload />
      </div>
    </>
  );
}

function useAnalysis(dataset: Dataset) {
  return useApi<Analysis>(dataset.target ? `/datasets/${dataset.id}/analysis` : null).data;
}

function Featured({ dataset }: { dataset: Dataset }) {
  const analysis = useAnalysis(dataset);
  return (
    <section className="featured">
      <div className="featured-text">
        <p className="small muted">{dataset.openedAt ? 'ბოლოს ამაზე მუშაობდი' : 'დაიწყე აქედან'}</p>
        <h2>{dataset.name}</h2>
        <p>{aboutOf(dataset)}</p>
        <p className="small muted">{sizeOf(dataset)}{dataset.sample && ', სანიმუშო'}</p>
        <Link className="button" href={`/datasets/${dataset.id}`}>ცხრილის გახსნა</Link>
      </div>
      <div className="paper">{analysis && <PaperChart analysis={analysis} />}</div>
    </section>
  );
}

function Row({ dataset }: { dataset: Dataset }) {
  const analysis = useAnalysis(dataset);
  return (
    <li>
      <Picture name={dataset.icon} />
      <div className="list-text">
        <h3><Link href={`/datasets/${dataset.id}`}>{dataset.name}</Link></h3>
        <p className="list-about">{aboutOf(dataset)}</p>
        <p className="small muted">{sizeOf(dataset)}{dataset.sample && ', სანიმუშო'}<br />დამატებულია {formatDate(dataset.createdAt)}</p>
      </div>
      {analysis && <SmallChart analysis={analysis} />}
    </li>
  );
}

function Samples({ onAdded }: { onAdded: () => void }) {
  const [error, setError] = useState('');
  async function add() {
    try {
      await api('/datasets/samples', { method: 'POST' });
      onAdded();
    } catch (reason) {
      setError(messageOf(reason));
    }
  }
  return (
    <div className="stack">
      <p>ატვირთე შენი CSV ფაილი ან სცადე მზა მაგალითებზე: სტუდენტები, ბინები, ამინდი.</p>
      <button className="text-button" onClick={add}>სანიმუშო ცხრილების დამატება</button>
      <p className="error" role="alert">{error}</p>
    </div>
  );
}
