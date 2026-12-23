import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import { HttpError } from './errors.js';
import { addSamples } from './samples.js';

const hashPassword = promisify(scrypt);
const COOKIE = 'session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const DUPLICATE_KEY = 11000; // MongoDB's error code for a value that must be unique

async function createPasswordRecord(password) {
  const salt = randomBytes(16);
  const hash = await hashPassword(password, salt, 64);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

async function passwordMatches(password, record) {
  const [salt, hash] = record.split(':').map((part) => Buffer.from(part, 'hex'));
  return timingSafeEqual(await hashPassword(password, salt, 64), hash);
}

// Compared against when the email is unknown, so both cases take equally long.
const DUMMY_RECORD = await createPasswordRecord('unused');

// Only the hash is stored: a leaked database does not contain usable sessions.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function readToken(req) {
  const pair = (req.headers.cookie ?? '').split(/;\s*/).find((part) => part.startsWith(`${COOKIE}=`));
  return pair?.slice(COOKIE.length + 1);
}

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: Boolean(process.env.VERCEL) || process.env.COOKIE_SECURE === 'true',
  path: '/',
};

export function requireUser(db) {
  return async (req, res, next) => {
    const token = readToken(req);
    const session = token && await db.collection('sessions').findOne({ _id: hashToken(token), expiresAt: { $gt: new Date() } });
    req.user = session && await db.collection('users').findOne({ _id: session.userId }, { projection: { password: 0 } });
    if (!req.user) throw new HttpError(401, 'ჯერ შედი ანგარიშში.');
    next();
  };
}

export function authRoutes(db) {
  const router = Router();

  async function startSession(res, userId) {
    const token = randomBytes(32).toString('hex');
    await db.collection('sessions').insertOne({ _id: hashToken(token), userId, expiresAt: new Date(Date.now() + SESSION_MS) });
    res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS });
  }

  function readCredentials(body) {
    const email = String(body?.email ?? '').trim().toLowerCase();
    const password = String(body?.password ?? '');
    return { email, password };
  }

  router.post('/register', async (req, res) => {
    const { email, password } = readCredentials(req.body);
    const name = String(req.body?.name ?? '').trim();
    if (!name || name.length > 80) throw new HttpError(400, 'ჩაწერე სახელი.');
    if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'ელფოსტა სწორად არ წერია.');
    if (password.length < 8) throw new HttpError(400, 'პაროლში მინიმუმ 8 სიმბოლო უნდა იყოს.');
    if (password.length > 200) throw new HttpError(400, 'პაროლი ძალიან გრძელია.');

    const user = { name, email, password: await createPasswordRecord(password) };
    try {
      await db.collection('users').insertOne(user);
    } catch (error) {
      if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'ამ ელფოსტით ანგარიში უკვე არსებობს.');
      throw error;
    }
    await addSamples(db, user._id);
    await startSession(res, user._id);
    res.status(201).json({ name, email });
  });

  router.post('/login', async (req, res) => {
    const { email, password } = readCredentials(req.body);
    const user = await db.collection('users').findOne({ email });
    const ok = await passwordMatches(password.slice(0, 200), user?.password ?? DUMMY_RECORD);
    if (!user || !ok) throw new HttpError(401, 'ელფოსტა ან პაროლი არასწორია.');
    await startSession(res, user._id);
    res.json({ name: user.name, email: user.email });
  });

  router.post('/logout', async (req, res) => {
    const token = readToken(req);
    if (token) await db.collection('sessions').deleteOne({ _id: hashToken(token) });
    res.clearCookie(COOKIE, cookieOptions).status(204).end();
  });

  router.get('/me', requireUser(db), (req, res) => {
    res.json({ name: req.user.name, email: req.user.email });
  });

  return router;
}
