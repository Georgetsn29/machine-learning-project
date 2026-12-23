'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type DragEvent } from 'react';
import { api, messageOf } from '@/lib/api';
import { SheetWithPeach } from './art';

const MAX_BYTES = 5 * 1024 * 1024;

export function Upload() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send(file?: File) {
    if (!file || busy) return;
    if (file.size > MAX_BYTES) return setError('ფაილი 5 MB-ზე დიდია.');
    setBusy(true);
    setError('');
    try {
      const { id } = await api<{ id: string }>(`/datasets?name=${encodeURIComponent(file.name)}`, { method: 'POST', file });
      router.push(`/datasets/${id}`);
    } catch (reason) {
      setError(messageOf(reason));
      setBusy(false);
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    send(event.dataTransfer.files[0]);
  }

  return (
    <section
      className={over ? 'upload upload-over' : 'upload'}
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <div className="upload-inner">
        <SheetWithPeach />
        <h2>დაამატე შენი ცხრილი</h2>
        <p>ჩააგდე აქ CSV ფაილი. პირველ სტრიქონში სვეტების სახელები უნდა ეწეროს.</p>
        <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(event) => { send(event.target.files?.[0]); event.target.value = ''; }} />
        <button className="button" onClick={() => input.current?.click()} disabled={busy}>{busy ? 'იტვირთება…' : 'ფაილის არჩევა'}</button>
        <p className="error" role="alert">{error}</p>
        <p className="small muted">მაქსიმუმ 5 MB</p>
      </div>
    </section>
  );
}
