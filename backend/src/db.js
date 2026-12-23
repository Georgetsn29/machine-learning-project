import { MongoClient } from 'mongodb';

export const DEFAULT_URL = 'mongodb://127.0.0.1:27017';

// Collections:
//   users    { name, email, password }
//   signups  { _id: random, name, email, password, code, attempts, createdAt, ip }   waiting for the emailed code
//   sessions { _id: token hash, userId, startedAt, expiresAt }
//   datasets { userId, name, about, icon, sample, target, columns, rowCount, createdAt, openedAt }
//   rows     { datasetId, n, cells }   one document per table row, since a document is limited to 16 MB
//   models   { userId, datasetId, target, method, features, result, createdAt }
export async function openDatabase({ url, name = 'ml_project' } = {}) {
  const client = new MongoClient(url || DEFAULT_URL, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const db = client.db(name);
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }), // MongoDB removes old sessions itself
    db.collection('signups').createIndex({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 }),
    db.collection('signups').createIndex({ email: 1 }),
    db.collection('datasets').createIndex({ userId: 1 }),
    db.collection('rows').createIndex({ datasetId: 1, n: 1 }, { unique: true }),
    db.collection('models').createIndex({ userId: 1, createdAt: -1 }),
    db.collection('models').createIndex({ datasetId: 1 }),
  ]);
  return { client, db };
}
