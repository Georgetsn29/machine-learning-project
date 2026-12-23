import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { LearningScene } from '@/components/art';

export default function RegisterPage() {
  return (
    <AuthForm
      action="register"
      title="რეგისტრაცია"
      lead="ანგარიში გჭირდება, რომ მონაცემები შეინახო."
      button="ანგარიშის შექმნა"
      footer={<>უკვე გაქვს ანგარიში? <Link href="/login">შედი</Link></>}
      scene={<LearningScene />}
    >
      <label className="field">სახელი<input name="name" autoComplete="name" maxLength={80} required /></label>
      <label className="field">ელფოსტა<input name="email" type="email" autoComplete="email" placeholder="name@example.com" required /></label>
      <div className="field">
        <label htmlFor="password">პაროლი</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} aria-describedby="password-hint" required />
        <span id="password-hint" className="hint">მინიმუმ 8 სიმბოლო</span>
      </div>
    </AuthForm>
  );
}
