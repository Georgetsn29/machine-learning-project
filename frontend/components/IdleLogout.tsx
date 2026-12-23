'use client';

import { useEffect, useState } from 'react';
import { api, logOut } from '@/lib/api';
import { Dialog } from './Dialog';

const IDLE_MS = 15 * 60 * 1000;
const WARN_MS = 60 * 1000; // the warning appears this long before the end
const REPORT_MS = 30 * 1000;
const KEY = 'last-activity'; // shared by all open tabs, so working in one keeps the others signed in
const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'];

const idleFor = () => Date.now() - Number(localStorage.getItem(KEY));
const markActive = () => localStorage.setItem(KEY, String(Date.now()));
const report = () => { api('/auth/me').catch(() => {}); }; // extends the session on the server

// Logs out after 15 minutes without activity, with a warning during the last one.
export function IdleLogout() {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    let reported = Date.now();
    let leaving = false;
    markActive();

    // Once the warning is due, only its button counts as activity.
    function active() {
      const idle = idleFor();
      if (idle > 1000 && idle < IDLE_MS - WARN_MS) markActive();
    }

    function check() {
      if (leaving) return;
      const idle = idleFor();
      if (idle >= IDLE_MS) {
        leaving = true;
        logOut('/login?idle=1');
      }
      setSecondsLeft(idle >= IDLE_MS - WARN_MS ? Math.max(0, Math.ceil((IDLE_MS - idle) / 1000)) : null);
      // Reading or scrolling sends nothing by itself, so tell the server about it.
      const now = Date.now();
      if (now - reported >= REPORT_MS && now - idle > reported) {
        reported = now;
        report();
      }
    }

    const timer = setInterval(check, 1000);
    for (const name of EVENTS) window.addEventListener(name, active, { passive: true, capture: true });
    return () => {
      clearInterval(timer);
      for (const name of EVENTS) window.removeEventListener(name, active, { capture: true });
    };
  }, []);

  function stay() {
    if (idleFor() >= IDLE_MS) return; // too late, already leaving
    markActive();
    setSecondsLeft(null);
    report();
  }

  if (secondsLeft === null) return null;
  return (
    <Dialog title="ისევ აქ ხარ?" onClose={stay}>
      <p>უმოქმედობის გამო ანგარიშიდან გამოხვალ <strong role="timer" className="countdown">{secondsLeft}</strong> წამში.</p>
      <div className="dialog-actions">
        <button className="button" onClick={stay}>დარჩენა</button>
        <button className="button button-outline" onClick={() => logOut()}>გასვლა</button>
      </div>
    </Dialog>
  );
}
