'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { api, messageOf } from '@/lib/api';
import { Brand } from './art';

type Props = { action: 'login' | 'register'; title: string; lead: string; button: string; footer: ReactNode; scene: ReactNode; children: ReactNode };

export function AuthForm({ action, title, lead, button, footer, scene, children }: Props) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/auth/${action}`, { method: 'POST', json: Object.fromEntries(new FormData(event.currentTarget)) });
      router.replace('/datasets');
    } catch (reason) {
      setError(messageOf(reason));
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className={`auth-scene auth-scene-${action}`}>{scene}</div>
      <main className="auth-main">
        <Brand />
        <div className="auth-title">
          <h1>{title}</h1>
          <p className="muted">{lead}</p>
        </div>
        <form method="post" onSubmit={submit}>
          {children}
          <p className="error" role="alert">{error}</p>
          <button className="button" disabled={busy}>{busy ? 'ერთი წამით…' : button}</button>
        </form>
        <p className="muted">{footer}</p>
      </main>
    </div>
  );
}
