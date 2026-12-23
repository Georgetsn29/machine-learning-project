import express from 'express';
import { authRoutes, requireUser } from './auth.js';
import { parseCsv } from './csv.js';
import { HttpError } from './errors.js';
import { addSamples } from './samples.js';
import { deleteDataset, describe, findDataset, insertDataset, readRows, toId } from './store.js';

const PAGE_SIZE = 100;

export function createApp(db, python) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/auth', authRoutes(db));
  app.use('/api/datasets', requireUser(db), datasetRoutes(db, python));
  app.use('/api/models', requireUser(db), modelRoutes(db));

  app.use((req, res) => {
    res.status(404).json({ error: 'ასეთი მისამართი არ არსებობს.' });
  });
  app.use((error, req, res, next) => {
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'ფაილი 5 MB-ზე დიდია.' });
    if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ error: 'მოთხოვნა არასწორია.' });
    console.error(error);
    res.status(500).json({ error: 'სერვერზე შეცდომა მოხდა. სცადე თავიდან.' });
  });
  return app;
}

const axis = (value) => (typeof value === 'string' ? value : null);

function datasetRoutes(db, python) {
  const router = express.Router();
  const find = (req) => findDataset(db, req.user._id, req.params.id);
  const load = async (req) => {
    const dataset = await find(req);
    return { ...dataset, rows: await readRows(db, dataset._id) };
  };

  router.get('/', async (req, res) => {
    const datasets = await db.collection('datasets').find({ userId: req.user._id }).sort({ openedAt: -1, createdAt: -1, _id: -1 }).toArray();
    res.json(datasets.map(describe));
  });

  router.post('/', express.raw({ type: () => true, limit: '5mb' }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(400, 'ფაილი ცარიელია.');
    let text;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(req.body);
    } catch {
      throw new HttpError(400, 'ფაილი UTF-8 კოდირებით შეინახე და თავიდან სცადე.');
    }
    const table = parseCsv(text);
    const name = String(req.query.name ?? '').replace(/\.csv$/i, '').trim().slice(0, 120) || 'ჩემი ცხრილი';
    // The answer is usually in the last column, so start with the last one that can be guessed.
    const target = (await python.run('targets', table)).at(-1) ?? null;
    res.status(201).json({ id: await insertDataset(db, req.user._id, { name, target, table }) });
  });

  router.post('/samples', async (req, res) => {
    await addSamples(db, req.user._id);
    res.status(204).end();
  });

  router.get('/:id', async (req, res) => {
    const { rows, ...dataset } = await load(req);
    const [targets] = await Promise.all([
      python.run('targets', { ...dataset, rows }),
      db.collection('datasets').updateOne({ _id: dataset._id }, { $set: { openedAt: Date.now() } }),
    ]);
    res.json({ ...describe(dataset), targets });
  });

  router.get('/:id/rows', async (req, res) => {
    const dataset = await find(req);
    const offset = Math.max(0, Math.trunc(Number(req.query.offset)) || 0);
    const limit = Math.min(PAGE_SIZE, Math.max(1, Math.trunc(Number(req.query.limit)) || PAGE_SIZE));
    res.json({ rows: await readRows(db, dataset._id, offset, limit), total: dataset.rowCount });
  });

  router.get('/:id/analysis', async (req, res) => {
    const dataset = await load(req);
    const target = String(req.query.target ?? dataset.target);
    res.json(await python.run('analyse', dataset, { target, x: axis(req.query.x), y: axis(req.query.y) }));
  });

  router.delete('/:id', async (req, res) => {
    await deleteDataset(db, (await find(req))._id);
    res.status(204).end();
  });

  router.post('/:id/models', async (req, res) => {
    const dataset = await load(req);
    const { target, method } = req.body ?? {};
    const features = Array.isArray(req.body?.features) ? [...new Set(req.body.features.map(String))] : [];
    const result = await python.run('train', dataset, { target: String(target), features, method: String(method) });
    const model = { userId: req.user._id, datasetId: dataset._id, target, method, features, result, createdAt: Date.now() };
    await db.collection('models').insertOne(model);
    res.status(201).json(describe(model));
  });
  return router;
}

function modelRoutes(db) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const userId = req.user._id;
    const [models, datasets] = await Promise.all([
      db.collection('models').find({ userId }).sort({ createdAt: -1, _id: -1 }).toArray(),
      db.collection('datasets').find({ userId }, { projection: { name: 1, icon: 1 } }).toArray(),
    ]);
    const byId = new Map(datasets.map((dataset) => [dataset._id.toString(), dataset]));
    res.json(models.flatMap((model) => {
      const dataset = byId.get(model.datasetId.toString());
      return dataset ? [{ ...describe(model), datasetName: dataset.name, icon: dataset.icon }] : [];
    }));
  });

  router.delete('/:id', async (req, res) => {
    const message = 'ასეთი მოდელი ვერ ვიპოვე.';
    const { deletedCount } = await db.collection('models').deleteOne({ _id: toId(req.params.id, message), userId: req.user._id });
    if (!deletedCount) throw new HttpError(404, message);
    res.status(204).end();
  });
  return router;
}
