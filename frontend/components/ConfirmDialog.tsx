'use client';

import { useEffect, useRef, useState } from 'react';
import { messageOf } from '@/lib/api';

type Props = { title: string; text: string; confirm: string; onConfirm: () => Promise<void>; onClose: () => void };

export function ConfirmDialog({ title, text, confirm, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function run() {
    setBusy(true);
    try {
      await onConfirm();
    } catch (reason) {
      setError(messageOf(reason));
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} onCancel={onClose} aria-labelledby="dialog-title">
      <div className="stack">
        <h2 id="dialog-title">{title}</h2>
        <p>{text}</p>
        <p className="error" role="alert">{error}</p>
        <div className="dialog-actions">
          <button className="button button-danger" onClick={run} disabled={busy}>{confirm}</button>
          <button className="text-button" onClick={onClose}>არა, დატოვე</button>
        </div>
      </div>
    </dialog>
  );
}
