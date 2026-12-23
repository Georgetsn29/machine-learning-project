import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const FOLDER = fileURLToPath(new URL('../../ml/', import.meta.url));
const PYTHON = path.join(FOLDER, process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python');

// Starts the Python service on a free port, for tests.
export async function startMl() {
  const probe = createServer().listen(0, '127.0.0.1');
  await new Promise((resolve) => probe.once('listening', resolve));
  const { port } = probe.address();
  await new Promise((resolve) => probe.close(resolve));

  const child = spawn(PYTHON, ['app.py'], { cwd: FOLDER, stdio: 'ignore', env: { ...process.env, ML_PORT: String(port) } });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 150; i++) {
    if (await fetch(url).then((r) => r.ok, () => false)) return { url, stop: () => child.kill() };
    await setTimeout(200);
  }
  child.kill();
  throw new Error('The Python service did not start. Run "npm run setup" first.');
}
