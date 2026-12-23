import nodemailer from 'nodemailer';
import { HttpError } from './errors.js';

// Returns a function that emails a registration code.
// Without mail settings, a local copy prints the code in the terminal instead.
export function connectMail({ user = process.env.SMTP_USER, password = process.env.SMTP_PASSWORD, host = process.env.SMTP_HOST || 'smtp.gmail.com' } = {}) {
  if (!user || !password) {
    return async (email, code) => {
      if (process.env.VERCEL) {
        console.error('SMTP_USER and SMTP_PASSWORD are not set.');
        throw new HttpError(503, 'კოდის გაგზავნა ჯერ არ მუშაობს. სცადე მოგვიანებით.');
      }
      console.log(`კოდი (${email}): ${code}`);
    };
  }
  const transport = nodemailer.createTransport({
    host,
    port: 465,
    secure: true,
    auth: { user, pass: password.replace(/\s/g, '') }, // Google shows app passwords with spaces
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return async (email, code) => {
    try {
      await transport.sendMail({
        from: { name: 'ML პროექტი', address: user },
        to: { name: '', address: email },
        subject: `${code} არის შენი კოდი`,
        text: `შენი კოდია ${code}\n\nჩაწერე ის რეგისტრაციის გვერდზე. კოდი 10 წუთი მოქმედებს.\n\nთუ რეგისტრაცია შენ არ დაგიწყია, ამ წერილს ყურადღება არ მიაქციო.`,
        html: `<div style="font-family:sans-serif;font-size:16px;line-height:1.5;color:#2b2838">
<p>ჩაწერე ეს კოდი რეგისტრაციის გვერდზე:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>
<p>კოდი 10 წუთი მოქმედებს.</p>
<p style="font-size:14px;color:#625e70">თუ რეგისტრაცია შენ არ დაგიწყია, ამ წერილს ყურადღება არ მიაქციო.</p></div>`,
      });
    } catch (error) {
      console.error('Mail:', error.code, error.responseCode, error.message);
      throw new HttpError(502, 'კოდი ვერ გავაგზავნე. შეამოწმე ელფოსტა და სცადე თავიდან.');
    }
  };
}
