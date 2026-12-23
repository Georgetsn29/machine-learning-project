import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import { HttpError } from './errors.js';
import { addSamples } from './samples.js';

const hashPassword = promisify(scrypt);
const COOKIE = 'session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // the longest a session can last
// The page logs out after 15 idle minutes. The extra one lets "stay" work until the last second.
const IDLE_MS = 16 * 60 * 1000;
const CODE_MS = 10 * 60 * 1000;
const CODE_ATTEMPTS = 5;
// Each registration sends an email, so there is a limit per address and per visitor.
const CODES_PER_HOUR = { email: 5, ip: 30 };
const DUPLICATE_KEY = 11000; // MongoDB's error code for a value that must be unique
const TAKEN = 'ამ ელფოსტით ანგარიში უკვე არსებობს.';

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
    const now = Date.now();
    // Every request moves the end of the session further away.
    const session = token && await db.collection('sessions').findOneAndUpdate(
      { _id: hashToken(token), expiresAt: { $gt: new Date(now) }, startedAt: { $gt: new Date(now - SESSION_MS) } },
      { $set: { expiresAt: new Date(now + IDLE_MS) } },
    );
    req.user = session && await db.collection('users').findOne({ _id: session.userId }, { projection: { password: 0 } });
    if (!req.user) throw new HttpError(401, 'ჯერ შედი ანგარიშში.');
    next();
  };
}

export function authRoutes(db, sendCode) {
  const router = Router();

  async function startSession(res, userId) {
    const token = randomBytes(32).toString('hex');
    const now = Date.now();
    await db.collection('sessions').insertOne({ _id: hashToken(token), userId, startedAt: new Date(now), expiresAt: new Date(now + IDLE_MS) });
    res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS });
  }

  // The account is created only after the emailed code comes back, in /register/verify.
  // The random id ties the code to this browser, so nobody else can swap in their own password.
  async function emailCode(req, { name, email, password }) {
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const ip = process.env.VERCEL ? req.headers['x-real-ip'] : undefined;
    const signups = db.collection('signups');
    const _id = randomBytes(16).toString('hex');
    await signups.insertOne({ _id, name, email, password, code: await createPasswordRecord(code), attempts: 0, createdAt: new Date(), ...(ip && { ip }) });
    try {
      const [byEmail, byIp] = await Promise.all([signups.countDocuments({ email }), ip ? signups.countDocuments({ ip }) : 0]);
      if (byEmail > CODES_PER_HOUR.email || byIp > CODES_PER_HOUR.ip) throw new HttpError(429, 'კოდი ძალიან ბევრჯერ მოითხოვე. სცადე ერთ საათში.');
      await sendCode(email, code);
    } catch (error) {
      await signups.deleteOne({ _id });
      throw error;
    }
    return { signup: _id, email };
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

    if (await db.collection('users').findOne({ email })) throw new HttpError(409, TAKEN);

    res.status(202).json(await emailCode(req, { name, email, password: await createPasswordRecord(password) }));
  });

  // A new code for a registration that has already started.
  router.post('/register/resend', async (req, res) => {
    const signup = await db.collection('signups').findOne({ _id: String(req.body?.signup ?? '') });
    if (!signup) throw new HttpError(410, 'რეგისტრაციის დრო ამოიწურა. დაიწყე თავიდან.');
    const { name, email, password } = signup;
    res.status(202).json(await emailCode(req, { name, email, password }));
  });

  router.post('/register/verify', async (req, res) => {
    const signups = db.collection('signups');
    const _id = String(req.body?.signup ?? '');
    // Counting the attempt before checking it keeps parallel guesses within the limit.
    const signup = await signups.findOneAndUpdate(
      { _id, attempts: { $lt: CODE_ATTEMPTS }, createdAt: { $gt: new Date(Date.now() - CODE_MS) } },
      { $inc: { attempts: 1 } },
      { returnDocument: 'after' },
    );
    if (!signup) throw new HttpError(410, 'ეს კოდი აღარ მოქმედებს. მოითხოვე ახალი.');
    if (!await passwordMatches(String(req.body?.code ?? '').slice(0, 20), signup.code)) {
      throw signup.attempts < CODE_ATTEMPTS
        ? new HttpError(400, 'კოდი არასწორია. შეამოწმე და თავიდან ჩაწერე.')
        : new HttpError(410, 'კოდი ბევრჯერ შეიყვანე არასწორად. მოითხოვე ახალი.');
    }

    const { name, email, password } = signup;
    const user = { name, email, password };
    try {
      await db.collection('users').insertOne(user);
    } catch (error) {
      if (error.code === DUPLICATE_KEY) throw new HttpError(409, TAKEN);
      throw error;
    }
    await signups.deleteMany({ email });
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
