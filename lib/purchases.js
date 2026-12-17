import { all, get, run } from './db.js';
import { newId, newToken, sha256 } from './auth.js';
import { HttpError } from './http.js';
import { FiberError, currency, getInvoice, newInvoice } from './fiber.js';

export const PAID = ['PAID_VERIFIED', 'FULFILLED'];
const expirySeconds = () => Number(process.env.INVOICE_EXPIRY_SECONDS) || 3600;

export async function createPurchase(product) {
  const id = newId();
  const token = newToken();
  run(`INSERT INTO purchases (id, token_hash, product_id, creator_id, product_title, file_key, file_name,
       expected_amount, asset, currency, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,'CREATED',?)`,
    id, sha256(token), product.id, product.creator_id, product.title, product.file_key, product.file_name,
    product.price, product.asset, currency(), Date.now());
  run("UPDATE purchases SET status = 'INVOICE_PENDING' WHERE id = ?", id);
  try {
    const res = await newInvoice({
      amount: product.price, description: `DropPay purchase ${id}`, expirySeconds: expirySeconds(),
    });
    const hash = res?.invoice?.data?.payment_hash;
    if (!hash || !res.invoice_address) throw new FiberError('Fiber returned an incomplete invoice');
    const invoiceMismatch = mismatch(
  {
    fiber_payment_hash: hash,
    currency: currency(),
    expected_amount: product.price,
  },
  res
);

if (invoiceMismatch) {
  throw new FiberError(
    `Fiber returned an invoice that failed ${invoiceMismatch} verification`
  );
}
    // UNIQUE constraints guarantee one invoice can never serve two purchases.
    run(`UPDATE purchases SET status = 'AWAITING_PAYMENT', fiber_payment_hash = ?, fiber_invoice = ?,
         invoice_expiry = ? WHERE id = ?`, hash, res.invoice_address, Date.now() + expirySeconds() * 1000, id);
  } catch (e) {
    run("UPDATE purchases SET status = 'FAILED', status_detail = 'Invoice could not be created' WHERE id = ?", id);
    console.error(e.message);
    throw new HttpError(503, 'The payment node is unavailable, so no invoice was created. Nothing was charged. Try again shortly.');
  }
  return { id, token };
}

function normalisePublicKey(value) {
  if (typeof value !== 'string') return '';
  const key = value.trim().replace(/^0x/i, '').toLowerCase();
  return /^0[23][0-9a-f]{64}$/.test(key) ? key : '';
}

function invoicePayeePublicKey(invoice) {
  const attrs = invoice?.data?.attrs;
  if (!Array.isArray(attrs)) return '';

  const payeeAttrs = attrs.filter(
    (attr) => attr && typeof attr === 'object' &&
      Object.hasOwn(attr, 'payee_public_key')
  );

  // Require exactly one payee attribute. Missing or ambiguous values fail closed.
  if (payeeAttrs.length !== 1) return '';
  return normalisePublicKey(payeeAttrs[0].payee_public_key);
}

function mismatch(purchase, result) {
  const inv = result?.invoice;
  if (!inv || typeof inv !== 'object') return 'invoice';
  if (inv.data?.payment_hash !== purchase.fiber_payment_hash) return 'payment hash';
  if (inv.currency !== purchase.currency) return 'network currency';

  if (inv.amount == null) return 'amount';
  try {
    if (BigInt(inv.amount) !== BigInt(purchase.expected_amount)) return 'amount';
  } catch {
    return 'amount';
  }

  const expectedPayee = normalisePublicKey(
    process.env.FIBER_EXPECTED_PAYEE_PUBLIC_KEY
  );
  if (!expectedPayee) return 'receiver configuration';

  const actualPayee = invoicePayeePublicKey(inv);
  if (!actualPayee || actualPayee !== expectedPayee) return 'payee';

  // A CKB invoice must not carry a token (UDT) script, otherwise another asset was paid.
  if ((inv.data.attrs || []).some((a) => a && typeof a === 'object' && 'udt_script' in a)) {
    return 'asset';
  }

  return null;
}

/**
 * The ONLY path that can mark a purchase as paid. It asks the receiving node; it never
 * accepts anything from the browser. Safe to call any number of times: every update is a
 * single conditional statement, so a paid purchase is never downgraded or re-fulfilled.
 */
export async function refreshPurchase(id) {
  const p = get('SELECT * FROM purchases WHERE id = ?', id);
  if (!p || PAID.includes(p.status) || !p.fiber_payment_hash) return { purchase: p, nodeError: false };

  let result;
  try {
    result = await getInvoice(p.fiber_payment_hash);
  } catch (e) {
    console.error(e.message);
    return { purchase: p, nodeError: true };
  }

  const set = (status, detail = null) => run(
    `UPDATE purchases SET status = ?, status_detail = ? WHERE id = ? AND status NOT IN ('PAID_VERIFIED','FULFILLED')`,
    status, detail, id);
  const wrong = mismatch(p, result);

  if (wrong) set('FAILED', `The node's record does not match this purchase (${wrong})`);
  else if (result.status === 'Paid') {
    run(`UPDATE purchases SET status = 'PAID_VERIFIED', status_detail = NULL, verified_at = ?
         WHERE id = ? AND status NOT IN ('PAID_VERIFIED','FULFILLED')`, Date.now(), id);
  } else if (result.status === 'Received') set('PROCESSING');
  else if (result.status === 'Cancelled') set('FAILED', 'The invoice was cancelled');
  else if (result.status === 'Expired') set('EXPIRED');
  else if (result.status === 'Open' && Date.now() > p.invoice_expiry) set('EXPIRED');

  return { purchase: get('SELECT * FROM purchases WHERE id = ?', id), nodeError: false };
}

// Catches payments made after a buyer closed the tab, when the creator opens the dashboard.
export async function reconcileCreator(creatorId) {
  const open = all(`SELECT id FROM purchases WHERE creator_id = ? AND status IN ('AWAITING_PAYMENT','PROCESSING')
    ORDER BY created_at DESC LIMIT 20`, creatorId);
  for (const { id } of open) if ((await refreshPurchase(id)).nodeError) break;
}

export function ownsPurchase(purchase, token) {
  return Boolean(purchase && token && sha256(token) === purchase.token_hash);
}
