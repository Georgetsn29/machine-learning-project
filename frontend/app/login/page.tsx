import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { AuthPage } from '@/components/AuthPage';
import { SortingScene } from '@/components/art';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ idle?: string }> }) {
  const { idle } = await searchParams;
  return (
    <AuthPage color="butter" title="შესვლა" lead={idle ? '15 წუთი აქტიური არ იყავი, ამიტომ ანგარიშიდან გამოხვედი. შედი თავიდან.' : 'შენი მონაცემები იქ დაგხვდება, სადაც დატოვე.'} scene={<SortingScene />}>
      <AuthForm action="login" button="შესვლა" footer={<>პირველად ხარ აქ? <Link href="/register">შექმენი ანგარიში</Link></>}>
        <label className="field">ელფოსტა<input name="email" type="email" autoComplete="email" placeholder="name@example.com" required /></label>
        <label className="field">პაროლი<input name="password" type="password" autoComplete="current-password" required /></label>
      </AuthForm>
    </AuthPage>
  );
}
