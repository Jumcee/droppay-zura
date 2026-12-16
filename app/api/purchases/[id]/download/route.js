import fs from 'node:fs/promises';
import { get, run } from '@/lib/db';
import { HttpError, rateLimit, route } from '@/lib/http';
import { PAID, ownsPurchase, refreshPurchase } from '@/lib/purchases';
import { filePath } from '@/lib/products';

export const GET = route(async (req, { id }) => {
  rateLimit(req, 'download', 30);
  const token = req.cookies.get(`dp_p_${id}`)?.value;
  if (!ownsPurchase(get('SELECT * FROM purchases WHERE id = ?', id), token)) throw new HttpError(404, 'Purchase not found.');
  const { purchase: p } = await refreshPurchase(id);
  const log = (result) => run('INSERT INTO download_events (purchase_id, timestamp, result) VALUES (?,?,?)', id, Date.now(), result);
  if (!PAID.includes(p.status)) { log('denied_unpaid'); throw new HttpError(402, 'Payment has not been verified for this purchase.'); }
  const data = await fs.readFile(filePath(p.file_key)).catch(() => { log('file_missing'); throw new HttpError(500, 'The file is missing. Contact the creator.'); });
  run("UPDATE purchases SET status = 'FULFILLED', fulfilled_at = ? WHERE id = ? AND status = 'PAID_VERIFIED'", Date.now(), id);
  log('delivered');
  return new Response(data, { headers: {
    'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store',
    'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(p.file_name)}`,
  } });
});
