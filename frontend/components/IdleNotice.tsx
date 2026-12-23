'use client';

import { useRouter } from 'next/navigation';
import { Dialog } from './Dialog';

export function IdleNotice() {
  const router = useRouter();
  const close = () => router.replace('/login'); // without ?idle, so reloading does not show it again
  return (
    <Dialog title="უმოქმედობის გამო ანგარიშიდან გამოხვედი" onClose={close}>
      <p>15 წუთი საიტზე არაფერი გაგიკეთებია. გასაგრძელებლად შედი თავიდან.</p>
      <div className="dialog-actions">
        <button className="button" onClick={close}>გასაგებია</button>
      </div>
    </Dialog>
  );
}
