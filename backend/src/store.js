import { ObjectId } from 'mongodb';
import { HttpError } from './errors.js';

// Accepts only the text form of an id, so a request cannot smuggle in a query object.
export function toId(value, message) {
  if (typeof value !== 'string' || !/^[0-9a-f]{24}$/i.test(value)) throw new HttpError(404, message);
  return new ObjectId(value);
}

export async function insertDataset(db, userId, { name, about = '', icon = 'sheet', sample = false, target = null, table }) {
  const _id = new ObjectId();
  const createdAt = Date.now();
  // Rows go first: the table shows up in the list only when it is complete.
  try {
    await db.collection('rows').insertMany(table.rows.map((cells, n) => ({ datasetId: _id, n, cells })), { ordered: false });
    await db.collection('datasets').insertOne({
      _id, userId, name, about, icon, sample, target,
      columns: table.columns, rowCount: table.rows.length, createdAt, openedAt: null,
    });
  } catch (error) {
    await db.collection('rows').deleteMany({ datasetId: _id });
    throw error;
  }
  return _id;
}

// Every read goes through the owner's id: another user's dataset looks like a missing one.
export async function findDataset(db, userId, id) {
  const message = 'ასეთი ცხრილი ვერ ვიპოვე.';
  const dataset = await db.collection('datasets').findOne({ _id: toId(id, message), userId });
  if (!dataset) throw new HttpError(404, message);
  return dataset;
}

export async function readRows(db, datasetId, offset = 0, limit = Infinity) {
  const query = { datasetId, n: { $gte: offset, $lt: offset + limit } };
  const documents = await db.collection('rows').find(query, { projection: { _id: 0, cells: 1 } }).sort({ n: 1 }).toArray();
  return documents.map((document) => document.cells);
}

export async function deleteDataset(db, datasetId) {
  await db.collection('datasets').deleteOne({ _id: datasetId });
  await Promise.all([
    db.collection('rows').deleteMany({ datasetId }),
    db.collection('models').deleteMany({ datasetId }),
  ]);
}

export const describe = ({ _id, userId, ...dataset }) => ({ id: _id.toString(), ...dataset });
