import { all, run } from '@/lib/db';
import { newId, requireUser } from '@/lib/auth';
import { HttpError, json, rateLimit, route } from '@/lib/http';
import { MAX_COVER, MAX_FILE, publicProduct, readFields, saveCover, saveResource } from '@/lib/products';

export const GET = route(async () => {
  const user = await requireUser();
  return json({ products: all('SELECT * FROM products WHERE creator_id = ? ORDER BY created_at DESC', user.id).map(publicProduct) });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(req, 'upload', 20);
  if (Number(req.headers.get('content-length')) > MAX_FILE + MAX_COVER + 100_000) throw new HttpError(413, 'Upload is too large.');
  const form = await req.formData().catch(() => { throw new HttpError(400, 'Invalid upload.'); });
  const f = readFields(form);
  const cover = await saveCover(form.get('cover'));
  const file = await saveResource(form.get('file'));
  const id = newId();
  run(`INSERT INTO products (id,creator_id,title,description,cover_key,cover_type,file_key,file_name,file_size,price,asset,published,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,'CKB',?,?)`,
    id, user.id, f.title, f.description, cover?.key ?? null, cover?.type ?? null, file.key, file.name, file.size,
    f.price, form.get('publish') ? 1 : 0, Date.now());
  return json({ id }, 201);
});
