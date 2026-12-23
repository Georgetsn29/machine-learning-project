'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { api, messageOf } from '@/lib/api';
import { Brand } from './art';
import { CodeForm } from './CodeForm';

type Props = { action: 'login' | 'register'; title: string; lead: string; button: string; footer: ReactNode; scene: ReactNode; children: ReactNode };
type Signup = { signup: string; email: string };

export function AuthForm({ action, title, lead, button, footer, scene, children }: Props) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({});
  const [signup, setSignup] = useState<Signup | null>(null); // set once the code has been emailed

  const register = async (json: object) => setSignup(await api<Signup>('/auth/register', { method: 'POST', json }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const json = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (action === 'register') {
        await register(json);
        setValues(json);
        setBusy(false);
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
    <div className="auth">
      <div className={`auth-scene auth-scene-${action}`}>{scene}</div>
      <main className="auth-main">
        <Brand />
        {signup && <CodeForm {...signup} resend={() => register(values)} back={() => setSignup(null)} />}
        {/* Hidden rather than removed, so going back finds the fields filled in. */}
        <div className="auth-step" hidden={signup !== null}>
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
        </div>
      </main>
    </div>
  );
}
