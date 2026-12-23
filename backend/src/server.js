import { createApp } from './app.js';
import { openDatabase } from './db.js';
import { connectMail } from './mail.js';
import { connectMl } from './ml.js';

const port = Number(process.env.PORT ?? 4000);

let db;
try {
  ({ db } = await openDatabase({ url: process.env.MONGODB_URL, name: process.env.MONGODB_DB }));
} catch (error) {
  console.error(`MongoDB-ს ვერ დავუკავშირდი. შეამოწმე, რომ ჩართულია.\n${error.message}`);
  process.exit(1);
}

const app = createApp(db, connectMl(), connectMail());
export default app; // Vercel runs the exported app itself

if (!process.env.VERCEL) {
  app.listen(port, '127.0.0.1', (error) => {
    if (error) throw error;
    console.log(`Backend: http://127.0.0.1:${port}`);
  });
}
