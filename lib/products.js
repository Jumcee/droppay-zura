import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from './db.js';
import { newId } from './auth.js';
import { HttpError } from './http.js';
import { formatCkb, parseCkb } from './money.js';

export const MAX_FILE = 25 * 1024 * 1024;
export const MAX_COVER = 2 * 1024 * 1024;
export const FILE_TYPES = ['.pdf', '.zip', '.md', '.txt', '.epub'];

export const filePath = (key) => path.join(DATA_DIR, 'files', path.basename(key));

async function save(buffer) {
  const key = newId();
  await fs.writeFile(filePath(key), buffer, { flag: 'wx' });
  return key;
}

export async function saveResource(file) {
  if (!file || typeof file === 'string' || !file.size) throw new HttpError(400, 'Choose a file to sell.');
  const ext = path.extname(file.name).toLowerCase();
  if (!FILE_TYPES.includes(ext)) throw new HttpError(400, `File must be one of: ${FILE_TYPES.join(', ')}`);
  if (file.size > MAX_FILE) throw new HttpError(400, 'File must be 25 MB or smaller.');
  const buf = Buffer.from(await file.arrayBuffer());
  if (ext === '.pdf' && buf.subarray(0, 4).toString() !== '%PDF') throw new HttpError(400, 'That is not a valid PDF.');
  if ((ext === '.zip' || ext === '.epub') && buf.subarray(0, 2).toString() !== 'PK') throw new HttpError(400, `That is not a valid ${ext} file.`);
  const name = path.basename(file.name).replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(-120);
  return { key: await save(buf), name, size: file.size };
}

export async function saveCover(file) {
  if (!file || typeof file === 'string' || !file.size) return null;
  if (file.size > MAX_COVER) throw new HttpError(400, 'Cover image must be 2 MB or smaller.');
  const buf = Buffer.from(await file.arrayBuffer());
  const type = buf.subarray(0, 4).toString('hex') === '89504e47' ? 'image/png'
    : buf.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'image/jpeg'
    : buf.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : null;
  if (!type) throw new HttpError(400, 'Cover must be a PNG, JPEG or WebP image.');
  return { key: await save(buf), type };
}

export function readFields(form) {
  const title = String(form.get('title') || '').trim();
  const description = String(form.get('description') || '').trim();
  const price = parseCkb(form.get('price'));
  if (title.length < 3 || title.length > 100) throw new HttpError(400, 'Title must be 3 to 100 characters.');
  if (description.length < 10 || description.length > 4000) throw new HttpError(400, 'Description must be 10 to 4000 characters.');
  if (price === null) throw new HttpError(400, 'Price must be above 0 and at most 10,000 CKB, with up to 8 decimals.');
  if ((form.get('asset') || 'CKB') !== 'CKB') throw new HttpError(400, 'Only CKB is supported in this release.');
  return { title, description, price: price.toString() };
}

const formatSize = (n) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

// What anyone may see. File keys and names never leave the server here.
export const publicProduct = (p) => ({
  id: p.id, title: p.title, description: p.description, price: formatCkb(p.price), asset: p.asset,
  kind: path.extname(p.file_name || '').slice(1).toUpperCase() || 'FILE', size: formatSize(p.file_size),
  cover: p.cover_key ? `/api/products/${p.id}/cover` : null, published: Boolean(p.published),
});
