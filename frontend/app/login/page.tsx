import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { AuthPage } from '@/components/AuthPage';
import { SortingScene } from '@/components/art';

export default function LoginPage() {
  return (
    <AuthPage color="butter" title="შესვლა" lead="შენი მონაცემები იქ დაგხვდება, სადაც დატოვე." scene={<SortingScene />}>
      <AuthForm action="login" button="შესვლა" footer={<>პირველად ხარ აქ? <Link href="/register">შექმენი ანგარიში</Link></>}>
        <label className="field">ელფოსტა<input name="email" type="email" autoComplete="email" placeholder="name@example.com" required /></label>
        <label className="field">პაროლი<input name="password" type="password" autoComplete="current-password" required /></label>
      </AuthForm>
    </AuthPage>
  );
}
