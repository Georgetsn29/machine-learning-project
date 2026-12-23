import { useEffect } from 'react';
import { api } from './api';

const IDLE_MS = 15 * 60 * 1000; // the server ends the session after the same time
const CHECK_MS = 30 * 1000;
const KEY = 'last-activity'; // shared by all open tabs, so working in one keeps the others signed in
const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'];

export function useIdleLogout() {
  useEffect(() => {
    const lastActivity = () => Number(localStorage.getItem(KEY));
    let reported = Date.now();
    let leaving = false;
    localStorage.setItem(KEY, String(reported));

    async function leaveIfIdle() {
      if (leaving || Date.now() - lastActivity() < IDLE_MS) return leaving;
      leaving = true;
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
      window.location.assign('/login?idle=1');
      return true;
    }

    // After the computer wakes up, the first movement must not count as "still active".
    function active() {
      const now = Date.now();
      if (now - lastActivity() >= IDLE_MS) leaveIfIdle();
      else if (now - lastActivity() > 1000) localStorage.setItem(KEY, String(now));
    }

    async function check() {
      if (await leaveIfIdle()) return;
      // Reading or scrolling sends nothing by itself, so tell the server about it.
      if (lastActivity() > reported) {
        reported = Date.now();
        api('/auth/me').catch(() => {});
      }
    }

    const timer = setInterval(check, CHECK_MS);
    document.addEventListener('visibilitychange', check);
    for (const name of EVENTS) window.addEventListener(name, active, { passive: true, capture: true });
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      for (const name of EVENTS) window.removeEventListener(name, active, { capture: true });
    };
  }, []);
}
