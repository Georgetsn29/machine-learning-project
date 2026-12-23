import path from 'node:path';
import type { NextConfig } from 'next';

const backend = process.env.BACKEND_URL ?? 'http://127.0.0.1:4000';

// The browser only talks to this site; /api is passed on to the Node.js backend.
const config: NextConfig = {
  turbopack: { root: path.join(__dirname, '..') },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }];
  },
};

export default config;
