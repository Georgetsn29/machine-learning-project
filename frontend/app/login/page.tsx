import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { SortingScene } from '@/components/art';

export default function LoginPage() {
  return (
    <AuthForm
      action="login"
      title="შესვლა"
      lead="შენი მონაცემები იქ დაგხვდება, სადაც დატოვე."
      button="შესვლა"
      footer={<>პირველად ხარ აქ? <Link href="/register">შექმენი ანგარიში</Link></>}
      scene={<SortingScene />}
    >
      <label className="field">ელფოსტა<input name="email" type="email" autoComplete="email" placeholder="name@example.com" required /></label>
      <label className="field">პაროლი<input name="password" type="password" autoComplete="current-password" required /></label>
    </AuthForm>
  );
}
