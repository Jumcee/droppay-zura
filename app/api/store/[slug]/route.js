import { all, get } from '@/lib/db';
import { HttpError, json, route } from '@/lib/http';
import { publicProduct } from '@/lib/products';

export const GET = route(async (_req, { slug }) => {
  const u = get('SELECT id, display_name, bio, store_slug FROM users WHERE store_slug = ?', slug);
  if (!u) throw new HttpError(404, 'Store not found.');
  const products = all('SELECT * FROM products WHERE creator_id = ? AND published = 1 ORDER BY created_at DESC', u.id);
  return json({ creator: { name: u.display_name, bio: u.bio, slug: u.store_slug }, products: products.map(publicProduct) });
});
