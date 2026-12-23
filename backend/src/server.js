import { createApp } from './app.js';
import { openDatabase } from './db.js';
import { startPython } from './python.js';

const port = Number(process.env.PORT ?? 4000);

let db;
try {
  ({ db } = await openDatabase({ url: process.env.MONGODB_URL, name: process.env.MONGODB_DB }));
} catch (error) {
  console.error(`MongoDB-ს ვერ დავუკავშირდი. შეამოწმე, რომ ჩართულია.\n${error.message}`);
  process.exit(1);
}

createApp(db, startPython()).listen(port, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`Backend: http://127.0.0.1:${port}`);
});
