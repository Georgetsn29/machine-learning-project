'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Picture } from '@/components/art';
import { Crate, Legend, Scatter } from '@/components/chart';
import { ColumnsTable } from '@/components/ColumnsTable';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { RowsTable } from '@/components/RowsTable';
import { TrainPanel } from '@/components/TrainPanel';
import { api, useApi, type Analysis, type Dataset } from '@/lib/api';
import { formatNumber } from '@/lib/format';

export default function DatasetPage() {
  const { id } = useParams<{ id: string }>();
  const { data: dataset, error } = useApi<Dataset & { targets: string[] }>(`/datasets/${id}`);
  if (!dataset) return error ? <p className="error">{error} <Link href="/datasets">ყველა მონაცემი</Link></p> : <p className="muted">იტვირთება…</p>;
  return <DatasetView key={dataset.id} dataset={dataset} />;
}

function DatasetView({ dataset }: { dataset: Dataset & { targets: string[] } }) {
  const router = useRouter();
  const [target, setTarget] = useState(dataset.target);
  const [axes, setAxes] = useState<{ x?: string; y?: string }>({});
  const [deleting, setDeleting] = useState(false);

  const query = target && new URLSearchParams({ target, ...axes });
  const { data: analysis, error } = useApi<Analysis>(query ? `/datasets/${dataset.id}/analysis?${query}` : null);

  function changeTarget(name: string) {
    setTarget(name);
    setAxes({});
  }

  async function remove() {
    await api(`/datasets/${dataset.id}`, { method: 'DELETE' });
    router.replace('/datasets');
  }

  return (
    <>
      <div className="title-row">
        <Picture name={dataset.icon} size={112} />
        <div>
          <h1>{dataset.name}</h1>
          <p className="muted">{dataset.sample && 'სანიმუშო ცხრილი: '}{formatNumber(dataset.rowCount)} სტრიქონი, {dataset.columns.length} სვეტი</p>
        </div>
        <button className="text-button" onClick={() => setDeleting(true)}>ცხრილის წაშლა</button>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!target && <p>ამ ცხრილში ისეთი სვეტი ვერ ვიპოვე, რომელსაც მოდელი გამოიცნობდა. საჭიროა რიცხვების სვეტი ან სვეტი, სადაც რამდენიმე პასუხი მეორდება.</p>}

      {analysis && (
        <>
          <div className="overview">
            <ChartSection dataset={dataset} analysis={analysis} onAxes={setAxes} />
            {analysis.kind === 'classification' && (
              <section className="crate">
                <h2>როგორ ნაწილდება „{analysis.target}“</h2>
                <Crate classes={analysis.classes} />
                <Legend classes={analysis.classes} counts />
                <p className="small">ერთი {analysis.classes.length === 2 ? 'ხილი' : 'ნიშანი'} სტრიქონების დაახლოებით 5%-ია.</p>
              </section>
            )}
          </div>
          <ColumnsTable analysis={analysis} />
          <TrainPanel key={analysis.target} datasetId={dataset.id} analysis={analysis} targets={dataset.targets} onTarget={changeTarget} />
        </>
      )}
      <RowsTable dataset={dataset} />

      {deleting && (
        <ConfirmDialog
          title={`წავშალო „${dataset.name}“?`}
          text="ცხრილთან ერთად მასზე გაწვრთნილი მოდელებიც წაიშლება. უკან დაბრუნება შეუძლებელია."
          confirm="წაშლა"
          onConfirm={remove}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}

function chartTitle({ kind, columns, chart, target }: Analysis) {
  if (!chart) return '';
  const useful = columns.filter((column) => !column.leak && column.strength !== undefined);
  const best = useful.reduce((top, column) => (column.strength! > (top?.strength ?? 0) ? column : top), useful[0]);
  if (best?.name === chart.x && best.strength! >= 0.1) {
    if (kind === 'classification') return `ჯგუფებს ყველაზე კარგად „${chart.x}“ ასხვავებს`;
    if (chart.y === target) return `„${target}“ ყველაზე მეტად ამ სვეტს უკავშირდება: „${chart.x}“`;
  }
  return `„${chart.x}“ და „${chart.y}“`;
}

function ChartSection({ dataset, analysis, onAxes }: { dataset: Dataset; analysis: Analysis; onAxes: (axes: { x: string; y: string }) => void }) {
  const { chart, classes } = analysis;
  if (!chart) return <section className="chart"><p className="muted">გრაფიკისთვის ორი რიცხვითი სვეტია საჭირო.</p></section>;
  const numbers = dataset.columns.filter((column) => column.type === 'number');
  const options = numbers.map((column) => <option key={column.name}>{column.name}</option>);

  return (
    <section className="chart">
      <h2>{chartTitle(analysis)}</h2>
      <div className="axes">
        <label>ვერტიკალურად<select value={chart.y} onChange={(event) => onAxes({ x: chart.x, y: event.target.value })}>{options}</select></label>
        <label>ჰორიზონტალურად<select value={chart.x} onChange={(event) => onAxes({ x: event.target.value, y: chart.y })}>{options}</select></label>
      </div>
      {classes.length > 0 && <Legend classes={classes} />}
      <Scatter chart={chart} classes={classes} />
    </section>
  );
}
