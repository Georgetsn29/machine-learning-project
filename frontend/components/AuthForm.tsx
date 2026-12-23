'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { api, messageOf } from '@/lib/api';
import { saveSignup, type Signup } from '@/lib/signup';

type Props = { action: 'login' | 'register'; button: string; footer: ReactNode; children: ReactNode };

export function AuthForm({ action, button, footer, children }: Props) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const json = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (action === 'register') {
        saveSignup(await api<Signup>('/auth/register', { method: 'POST', json }));
        router.push('/register/verify');
      } else {
        await api('/auth/login', { method: 'POST', json });
        router.replace('/datasets');
      }
    } catch (reason) {
      setError(messageOf(reason));
      setBusy(false);
    }
  }

  return (
    <>
      <form method="post" onSubmit={submit}>
        {children}
        <p className="error" role="alert">{error}</p>
        <button className="button" disabled={busy}>{busy ? 'ერთი წამით…' : button}</button>
      </form>
      <p className="muted">{footer}</p>
    </>
  );
}
