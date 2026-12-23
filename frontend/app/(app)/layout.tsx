'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Brand } from '@/components/art';
import { api, useApi, type User } from '@/lib/api';
import { useIdleLogout } from '@/lib/idle';

const LINKS = [['/datasets', 'მონაცემები'], ['/models', 'მოდელები']] as const;

export default function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: user, error } = useApi<User>('/auth/me');
  useIdleLogout();

  async function logOut() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    window.location.assign('/login');
  }

  return (
    <>
      <header className="wrap header">
        <Link href="/datasets" className="header-brand"><Brand /></Link>
        <nav aria-label="მთავარი">
          {LINKS.map(([href, name]) => (
            <Link key={href} href={href} aria-current={pathname.startsWith(href) ? 'page' : undefined}>{name}</Link>
          ))}
        </nav>
        {user && (
          <div className="header-user">
            <span className="muted">{user.email}</span>
            <button className="text-button" onClick={logOut}>გასვლა</button>
          </div>
        )}
      </header>
      <main className="wrap main">{user ? children : <p className={error ? 'error' : 'muted'}>{error || 'იტვირთება…'}</p>}</main>
    </>
  );
}
