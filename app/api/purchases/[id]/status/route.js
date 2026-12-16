import { get } from '@/lib/db';
import { HttpError, json, route } from '@/lib/http';
import { PAID, ownsPurchase, refreshPurchase } from '@/lib/purchases';
import { formatCkb } from '@/lib/money';

export const GET = route(async (req, { id }) => {
  const token = req.cookies.get(`dp_p_${id}`)?.value;
  if (!ownsPurchase(get('SELECT * FROM purchases WHERE id = ?', id), token)) throw new HttpError(404, 'Purchase not found.');
  const { purchase: p, nodeError } = await refreshPurchase(id);
  return json({
    status: p.status, detail: p.status_detail, nodeError, title: p.product_title,
    amount: formatCkb(p.expected_amount), asset: p.asset, invoice: p.fiber_invoice,
    paymentHash: p.fiber_payment_hash, expiresAt: p.invoice_expiry, canDownload: PAID.includes(p.status),
  });
});
