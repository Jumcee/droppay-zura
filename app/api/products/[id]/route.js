import { get, run } from '@/lib/db';
import { currentUser, requireUser } from '@/lib/auth';
import { HttpError, json, route } from '@/lib/http';
import { publicProduct, readFields, saveCover, saveResource } from '@/lib/products';

export const GET = route(async (_req, { id }) => {
  const p = get('SELECT * FROM products WHERE id = ?', id);
  if (!p || (!p.published && (await currentUser())?.id !== p.creator_id)) throw new HttpError(404, 'Product not found.');
  return json({ product: publicProduct(p) });
});

// JSON {published} toggles visibility; multipart form data edits the product.
export const PATCH = route(async (req, { id }) => {
  const user = await requireUser();
  const p = get('SELECT * FROM products WHERE id = ? AND creator_id = ?', id, user.id);
  if (!p) throw new HttpError(404, 'Product not found.');
  if (req.headers.get('content-type')?.includes('application/json')) {
    const { published } = await req.json();
    run('UPDATE products SET published = ? WHERE id = ?', published ? 1 : 0, id);
  } else {
    const form = await req.formData();
    const f = readFields(form);
    const cover = await saveCover(form.get('cover'));
    const file = form.get('file')?.size ? await saveResource(form.get('file')) : null;
    run(`UPDATE products SET title=?, description=?, price=?, cover_key=?, cover_type=?, file_key=?, file_name=?, file_size=?, published=? WHERE id=?`,
      f.title, f.description, f.price, cover?.key ?? p.cover_key, cover?.type ?? p.cover_type,
      file?.key ?? p.file_key, file?.name ?? p.file_name, file?.size ?? p.file_size, form.get('publish') ? 1 : 0, id);
  }
  return json({ ok: true });
});
