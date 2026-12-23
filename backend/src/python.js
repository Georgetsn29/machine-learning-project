import { spawn } from 'node:child_process';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { HttpError } from './errors.js';

const ML_FOLDER = fileURLToPath(new URL('../../ml/', import.meta.url));
const PYTHON = path.join(ML_FOLDER, process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python');
const TIMEOUT_MS = 60_000;

// Keeps one Python process (ml/worker.py) running, since loading scikit-learn takes seconds.
// Tasks and answers are single lines of JSON. After a crash the next task starts a new process.
export function startPython({ python = process.env.PYTHON || PYTHON, timeout = TIMEOUT_MS } = {}) {
  let worker = null;
  let lastId = 0;

  function start() {
    const child = spawn(python, ['worker.py'], { cwd: ML_FOLDER, stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, PYTHONUTF8: '1' } });
    const current = { child, waiting: new Map() };
    const stop = (reason) => {
      if (worker === current) worker = null;
      for (const { reject } of current.waiting.values()) reject(new Error(`Python: ${reason}`));
      current.waiting.clear();
    };
    child.on('error', (error) => stop(`${error.message}. Run "npm run setup" first.`));
    child.on('exit', (code) => stop(`stopped with code ${code}`));
    child.stdin.on('error', () => {}); // 'exit' reports it
    createInterface({ input: child.stdout }).on('line', (line) => {
      const { id, result, error, crash } = JSON.parse(line);
      const task = current.waiting.get(id);
      if (!task) return;
      current.waiting.delete(id);
      if (error) task.reject(new HttpError(400, error));
      else if (crash) task.reject(new Error('Python: the task failed, see the log above'));
      else task.resolve(result);
    });
    return current;
  }

  async function run(command, { columns, rows }, options = {}) {
    worker ??= start();
    const { child, waiting } = worker;
    const id = ++lastId;
    let timer;
    try {
      return await new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject });
        timer = setTimeout(() => {
          waiting.delete(id);
          child.kill();
          reject(new HttpError(503, 'გამოთვლას ძალიან დიდი დრო დასჭირდა. სცადე ნაკლები სვეტით.'));
        }, timeout);
        child.stdin.write(`${JSON.stringify({ id, command, columns, rows, options })}\n`);
      });
    } finally {
      clearTimeout(timer);
    }
  }

  worker = start(); // warm up before the first request
  return { run, close: () => worker?.child.kill() };
}
