import { all } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, route } from '@/lib/http';
import { reconcileCreator } from '@/lib/purchases';
import { formatCkb } from '@/lib/money';

export const GET = route(async () => {
  const user = await requireUser();
  await reconcileCreator(user.id);
  const rows = all('SELECT id, product_title, expected_amount, asset, status, created_at FROM purchases WHERE creator_id = ? ORDER BY created_at DESC LIMIT 100', user.id);
  return json({ sales: rows.map((r) => ({ ...r, expected_amount: formatCkb(r.expected_amount) })) });
});
