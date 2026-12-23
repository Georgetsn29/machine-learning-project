import { gzipSync } from 'node:zlib';
import { HttpError } from './errors.js';

// Sends a table to the Python service (ml/app.py) and returns its answer.
export function connectMl({ url = process.env.ML_URL || 'http://127.0.0.1:5000', timeout = 60_000 } = {}) {
  return async function run(task, { columns, rows }, options = {}) {
    let response;
    try {
      response = await fetch(new URL(task, url.endsWith('/') ? url : `${url}/`), {
        method: 'POST',
        body: gzipSync(JSON.stringify({ columns, rows, options })),
        signal: AbortSignal.timeout(timeout),
      });
    } catch (error) {
      console.error('ML service:', error.cause ?? error);
      throw new HttpError(503, error.name === 'TimeoutError'
        ? 'გამოთვლას ძალიან დიდი დრო დასჭირდა. სცადე ნაკლები სვეტით.'
        : 'ანალიზის სერვისი ჯერ არ პასუხობს. სცადე ცოტა ხანში.');
    }
    if (response.ok) return response.json();
    if (response.status === 400) throw new HttpError(400, (await response.json()).error);
    throw new Error(`ML service: ${task} failed with status ${response.status}`);
  };
}
