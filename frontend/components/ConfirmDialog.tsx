'use client';

import { useState } from 'react';
import { messageOf } from '@/lib/api';
import { Dialog } from './Dialog';

type Props = { title: string; text: string; confirm: string; onConfirm: () => Promise<void>; onClose: () => void };

export function ConfirmDialog({ title, text, confirm, onConfirm, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      <p className="error" role="alert">{error}</p>
      <div className="dialog-actions">
        <button className="button button-danger" onClick={run} disabled={busy}>{confirm}</button>
        <button className="text-button" onClick={onClose}>არა, დატოვე</button>
      </div>
    </Dialog>
  );
}
