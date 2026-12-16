import { get } from '@/lib/db';
import { cookieOptions } from '@/lib/auth';
import { HttpError, json, rateLimit, route } from '@/lib/http';
import { ownsPurchase } from '@/lib/purchases';

// Restores access on another device from the private purchase link.
export const POST = route(async (req, { id }) => {
  rateLimit(req, 'claim', 20);
  const { key } = await req.json().catch(() => ({}));
  if (!ownsPurchase(get('SELECT * FROM purchases WHERE id = ?', id), key)) throw new HttpError(404, 'Purchase not found.');
  const res = json({ ok: true });
  res.cookies.set(`dp_p_${id}`, key, cookieOptions(90 * 24 * 3600));
  return res;
});
