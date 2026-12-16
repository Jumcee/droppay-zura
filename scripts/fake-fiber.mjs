// SIMULATED Fiber node for development and tests only. It moves no money.
// Its invoices start with "SIMULATED", which makes the app show a warning banner.
import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.FAKE_FIBER_PORT) || 8299;
const invoices = new Map();

http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const send = (data) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
    const msg = JSON.parse(body || '{}');
    // Test control: POST /set {payment_hash, status, amount?}
    if (req.url === '/set') {
      const inv = invoices.get(msg.payment_hash);
      if (inv && msg.status) inv.status = msg.status;
      if (inv && msg.amount) inv.invoice.amount = msg.amount;
      return send({ ok: Boolean(inv) });
    }
    const reply = (result) => send({ jsonrpc: '2.0', id: msg.id, result });
    const p = msg.params?.[0];
    if (msg.method === 'node_info') return reply({ version: 'SIMULATED' });
    if (msg.method === 'new_invoice') {
      const hash = '0x' + crypto.randomBytes(32).toString('hex');
      const record = {
        invoice_address: 'SIMULATED-' + hash.slice(2),
        invoice: { currency: p.currency, amount: p.amount, data: { payment_hash: hash, attrs: [{ description: p.description }] } },
        status: 'Open',
      };
      invoices.set(hash, record);
      return reply(record);
    }
    if (msg.method === 'get_invoice' && invoices.has(p.payment_hash)) return reply(invoices.get(p.payment_hash));
    send({ jsonrpc: '2.0', id: msg.id, error: { code: -32602, message: 'invoice not found or unknown method' } });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`SIMULATED Fiber RPC on http://127.0.0.1:${PORT}`));
