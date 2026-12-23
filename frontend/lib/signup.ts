// The registration waiting for its emailed code. Kept for this browser tab, so reloading the page does not lose it.
export type Signup = { signup: string; email: string };

const KEY = 'signup';

export const saveSignup = (signup: Signup) => sessionStorage.setItem(KEY, JSON.stringify(signup));
export const clearSignup = () => sessionStorage.removeItem(KEY);
export function loadSignup(): Signup | null {
  const text = sessionStorage.getItem(KEY);
  return text ? JSON.parse(text) : null;
}
