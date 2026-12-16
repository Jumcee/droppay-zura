import { get } from '@/lib/db';
import { cookieOptions } from '@/lib/auth';
import { HttpError, json, rateLimit, route } from '@/lib/http';
import { createPurchase } from '@/lib/purchases';

export const POST = route(async (req, { id }) => {
  rateLimit(req, 'purchase', 10);
  const product = get('SELECT * FROM products WHERE id = ? AND published = 1', id);
  if (!product) throw new HttpError(404, 'Product not found.');
  const { id: purchaseId, token } = await createPurchase(product);
  const res = json({ id: purchaseId, key: token }, 201);
  res.cookies.set(`dp_p_${purchaseId}`, token, cookieOptions(90 * 24 * 3600));
  return res;
});
