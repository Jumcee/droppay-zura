// Server-only client for the RECEIVING Fiber node's JSON-RPC.
export class FiberError extends Error {}

async function rpc(method, params) {
  const url = process.env.FIBER_RPC_URL;
  if (!url) throw new FiberError('FIBER_RPC_URL is not set');
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.FIBER_RPC_TOKEN) headers.Authorization = `Bearer ${process.env.FIBER_RPC_TOKEN}`;
  let body;
  try {
    const res = await fetch(url, {
      method: 'POST', headers, cache: 'no-store', signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    body = await res.json();
  } catch (e) {
    throw new FiberError(`Fiber node unreachable (${method}): ${e.message}`);
  }
  if (body.error) throw new FiberError(`Fiber ${method} failed: ${body.error.message}`);
  return body.result;
}

const hex = (n) => '0x' + BigInt(n).toString(16);
export const currency = () => process.env.FIBER_CURRENCY || 'Fibt';

export const nodeInfo = () => rpc('node_info', []);
export const newInvoice = ({ amount, description, expirySeconds }) =>
  rpc('new_invoice', [{ amount: hex(amount), currency: currency(), description, expiry: hex(expirySeconds) }]);
export const getInvoice = (paymentHash) => rpc('get_invoice', [{ payment_hash: paymentHash }]);
