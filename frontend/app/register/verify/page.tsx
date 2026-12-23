'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AuthPage } from '@/components/AuthPage';
import { CodeInput } from '@/components/CodeInput';
import { LearningScene } from '@/components/art';
import { api, messageOf } from '@/lib/api';
import { clearSignup, loadSignup, saveSignup, type Signup } from '@/lib/signup';

const RESEND_SECONDS = 60;

export default function VerifyPage() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [signup, setSignup] = useState<Signup | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    const saved = loadSignup();
    if (!saved) return router.replace('/register');
    setSignup(saved);
    input.current?.focus();
  }, [router]);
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
      setCode('');
      input.current?.focus();
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    attempt(async () => {
      await api('/auth/register/verify', { method: 'POST', json: { signup: signup?.signup, code } });
      clearSignup();
      router.replace('/datasets');
    });
  }

  const sendAgain = () => attempt(async () => {
    const next = await api<Signup>('/auth/register/resend', { method: 'POST', json: { signup: signup?.signup } });
    saveSignup(next);
    setSignup(next);
    setCode('');
    setWait(RESEND_SECONDS);
    setBusy(false);
    input.current?.focus();
  });

  return (
    <AuthPage
      color="mint"
      title="შეამოწმე ელფოსტა"
      lead={<>6-ნიშნა კოდი გამოგიგზავნეთ მისამართზე <strong className="address">{signup?.email}</strong>. თუ არ ჩანს, სპამშიც ნახე.</>}
      scene={<LearningScene />}
    >
      <form onSubmit={submit}>
        <div className="field code-field">
          <label htmlFor="code">კოდი</label>
          <CodeInput ref={input} value={code} onChange={setCode} />
        </div>
        <p className="error" role="alert">{error}</p>
        <button className="button" disabled={busy || !signup}>{busy ? 'ერთი წამით…' : 'დადასტურება'}</button>
      </form>
      <div className="code-actions">
        <button type="button" className="text-button" disabled={busy || wait > 0} onClick={sendAgain}>
          {wait ? `ახალი კოდი ${wait} წამში` : 'ახალი კოდის გაგზავნა'}
        </button>
        <Link className="text-button" href="/register">სხვა ელფოსტა</Link>
      </div>
    </AuthPage>
  );
}
