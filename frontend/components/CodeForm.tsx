'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, messageOf } from '@/lib/api';

const RESEND_SECONDS = 60;

type Props = { signup: string; email: string; resend: () => Promise<void>; back: () => void };

export function CodeForm({ signup, email, resend, back }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function attempt(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (reason) {
      setError(messageOf(reason));
      setBusy(false);
      input.current?.select();
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    attempt(async () => {
      await api('/auth/register/verify', { method: 'POST', json: { signup, code } });
      router.replace('/datasets');
    });
  }

  const sendAgain = () => attempt(async () => {
    await resend();
    setCode('');
    setWait(RESEND_SECONDS);
    setBusy(false);
    input.current?.focus();
  });

  return (
    <>
      <div className="auth-title">
        <h1>შეამოწმე ელფოსტა</h1>
        <p className="muted">6-ნიშნა კოდი გამოგიგზავნეთ მისამართზე <strong className="address">{email}</strong>. თუ არ ჩანს, სპამშიც ნახე.</p>
      </div>
      <form onSubmit={submit}>
        <label className="field">კოდი
          <input
            ref={input}
            className="code-input"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            title="6 ციფრი"
            required
          />
        </label>
        <p className="error" role="alert">{error}</p>
        <button className="button" disabled={busy}>{busy ? 'ერთი წამით…' : 'დადასტურება'}</button>
      </form>
      <div className="code-actions">
        <button type="button" className="text-button" disabled={busy || wait > 0} onClick={sendAgain}>
          {wait ? `ახალი კოდი ${wait} წამში` : 'ახალი კოდის გაგზავნა'}
        </button>
        <button type="button" className="text-button" disabled={busy} onClick={back}>მონაცემების შეცვლა</button>
      </div>
    </>
  );
}
