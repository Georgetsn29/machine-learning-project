import type { ReactNode } from 'react';
import { Brand } from './art';

type Props = { color: 'butter' | 'mint'; title: string; lead: ReactNode; scene: ReactNode; children: ReactNode };

export function AuthPage({ color, title, lead, scene, children }: Props) {
  return (
    <div className="auth">
      <div className={`auth-scene auth-scene-${color}`}>{scene}</div>
      <main className="auth-main">
        <Brand />
        <div className="auth-title">
          <h1>{title}</h1>
          <p className="muted">{lead}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
