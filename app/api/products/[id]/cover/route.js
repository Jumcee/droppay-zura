import fs from 'node:fs/promises';
import { get } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { HttpError, route } from '@/lib/http';
import { filePath } from '@/lib/products';

export const GET = route(async (_req, { id }) => {
  const p = get('SELECT * FROM products WHERE id = ?', id);
  if (!p?.cover_key || (!p.published && (await currentUser())?.id !== p.creator_id)) throw new HttpError(404, 'No cover.');
  return new Response(await fs.readFile(filePath(p.cover_key)), { headers: { 'Content-Type': p.cover_type } });
});
