// End-to-end tests against a running production build and the SIMULATED Fiber node.
// They prove application behaviour, NOT Fiber payments. Run `npm run build` first.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const APP = 'http://localhost:3199', FAKE = 'http://127.0.0.1:8299';
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'droppay-test-'));
const env = {
  ...process.env,
  DATA_DIR: dataDir,
  FIBER_RPC_URL: FAKE,
  FIBER_CURRENCY: 'Fibt',
  FIBER_EXPECTED_PAYEE_PUBLIC_KEY: '03bf817ed13e28ba7d553c3bfc8218dde2af573677b8001779cb2a8540592c89b3',
  APP_BASE_URL: APP,
  INVOICE_EXPIRY_SECONDS: '3600', NEXT_TELEMETRY_DISABLED: '1' };
const start = (args) => spawn(process.execPath, args, { env, stdio: 'ignore' });
const startFake = () => start(['scripts/fake-fiber.mjs']);
let fake = startFake();
const app = start(['node_modules/next/dist/bin/next', 'start', '-p', '3199']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function stopChild(child) {
  if (child.exitCode !== null) return;

  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill('SIGTERM');

  await Promise.race([
    exited,
    sleep(5000).then(() => {
      throw new Error('Timed out waiting for the fake Fiber process to stop');
    }),
  ]);
}

async function waitForFake(child, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'No response from fake Fiber';

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Fake Fiber exited unexpectedly with code ${child.exitCode}`);
    }

    try {
      const response = await fetch(FAKE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 99,
          method: 'node_info',
          params: [],
        }),
      });

      const data = await response.json();

      if (response.ok && data?.result?.version === 'SIMULATED') return;
      lastError = 'Fake Fiber returned an unexpected response';
    } catch (error) {
      lastError = error.message;
    }

    await sleep(100);
  }

  throw new Error(`Fake Fiber did not become ready: ${lastError}`);
}

let ip = 0, failed = 0;

async function call(url, { cookie, body, form, method = body || form ? 'POST' : 'GET', headers = {} } = {}) {
  const res = await fetch(APP + url, {
    method, body: form || (body ? JSON.stringify(body) : undefined),
    headers: { 'x-forwarded-for': `10.0.0.${ip++ % 250}`, ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }), ...headers },
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
}
const set = (payment_hash, change) => fetch(`${FAKE}/set`, { method: 'POST', body: JSON.stringify({ payment_hash, ...change }) });

async function configureNextInvoice(overrides) {
  const response = await fetch(`${FAKE}/configure`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(overrides),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
}
async function test(name, fn) {
  try { await fn(); console.log('PASS', name); } catch (e) { failed++; console.log('FAIL', name, '\n     ', e.message); }
}
function productForm(title, content, filename = 'guide.txt', price = '1') {
  const f = new FormData();
  f.set('title', title); f.set('description', 'A test resource description.'); f.set('price', price); f.set('publish', 'on');
  f.set('file', new Blob([content]), filename);
  return f;
}
async function buy(productId) {
  const r = await call(`/api/products/${productId}/purchase`, { method: 'POST' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const s = await call(`/api/purchases/${r.data.id}/status`, { cookie: r.cookie });
  return { id: r.data.id, key: r.data.key, cookie: r.cookie, hash: s.data.paymentHash, first: s.data };
}
const download = (p, cookie = p.cookie) => call(`/api/purchases/${p.id}/download`, { cookie });
const status = async (p) => (await call(`/api/purchases/${p.id}/status`, { cookie: p.cookie })).data;

try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(APP + '/api/health')).ok) break; } catch {} await sleep(250); }
  let creator, other, a, b, p1;
  await test('register and log in', async () => {
    const r = await call('/api/auth/register', { body: { email: 'c@test.dev', password: 'password123', displayName: 'Ada', storeSlug: 'ada' } });
    assert.equal(r.status, 201); creator = r.cookie;
    assert.equal((await call('/api/auth/login', { body: { email: 'c@test.dev', password: 'password123' } })).status, 200);
    assert.equal((await call('/api/auth/login', { body: { email: 'c@test.dev', password: 'wrongpass1' } })).status, 401);
  });
  await test('creator endpoints need a session; cross-origin writes refused', async () => {
    assert.equal((await call('/api/products')).status, 401);
    assert.equal((await call('/api/creator/sales')).status, 401);
    assert.equal((await call('/api/auth/logout', { method: 'POST', headers: { origin: 'https://evil.example' } })).status, 403);
  });
  await test('create and publish two products; reject bad input', async () => {
    a = (await call('/api/products', { cookie: creator, form: productForm('Product A', 'CONTENT-A') })).data.id;
    b = (await call('/api/products', { cookie: creator, form: productForm('Product B', 'CONTENT-B') })).data.id;
    assert.ok(a && b);
    assert.equal((await call('/api/products', { cookie: creator, form: productForm('Bad type', 'x', 'x.exe') })).status, 400);
    assert.equal((await call('/api/products', { cookie: creator, form: productForm('Bad price', 'x', 'x.txt', '0') })).status, 400);
    assert.equal((await call('/api/products', { cookie: creator, form: productForm('Fake pdf', 'x', 'x.pdf') })).status, 400);
  });
  await test('public store shows published products without file details', async () => {
    const r = await call('/api/store/ada');
    assert.equal(r.data.products.length, 2);
    assert.doesNotMatch(JSON.stringify(r.data), /file_key|file_name|guide\.txt/);
  });
  await test('another creator cannot edit my product', async () => {
    other = (await call('/api/auth/register', { body: { email: 'o@test.dev', password: 'password123', displayName: 'Obi', storeSlug: 'obi' } })).cookie;
    assert.equal((await call(`/api/products/${a}`, { cookie: other, method: 'PATCH', body: { published: false } })).status, 404);
  });
  await test('invoice creation rejects a wrong payee', async () => {
    await configureNextInvoice({
      payee_public_key: '02' + '11'.repeat(32),
    });
    const response = await call(`/api/products/${a}/purchase`, { method: 'POST' });
    assert.equal(response.status, 503, JSON.stringify(response.data));
    assert.equal(Object.hasOwn(response.data, 'key'), false);
    assert.equal(Object.hasOwn(response.data, 'invoice'), false);
  });

  await test('invoice creation rejects a missing payee', async () => {
    await configureNextInvoice({ remove_payee: true });
    const response = await call(`/api/products/${a}/purchase`, { method: 'POST' });
    assert.equal(response.status, 503, JSON.stringify(response.data));
  });

  await test('invoice creation rejects duplicate payee attributes', async () => {
    await configureNextInvoice({ duplicate_payee: true });
    const response = await call(`/api/products/${a}/purchase`, { method: 'POST' });
    assert.equal(response.status, 503, JSON.stringify(response.data));
  });

  await test('invoice creation rejects an incorrect amount', async () => {
    await configureNextInvoice({ amount: '0x1' });
    const response = await call(`/api/products/${a}/purchase`, { method: 'POST' });
    assert.equal(response.status, 503, JSON.stringify(response.data));
  });

  await test('invoice creation rejects an incorrect currency', async () => {
    await configureNextInvoice({ currency: 'CKB' });
    const response = await call(`/api/products/${a}/purchase`, { method: 'POST' });
    assert.equal(response.status, 503, JSON.stringify(response.data));
  });

  await test('checkout creates an invoice; unpaid download refused', async () => {
    p1 = await buy(a);
    assert.equal(p1.first.status, 'AWAITING_PAYMENT'); assert.ok(p1.first.invoice);
    assert.equal((await download(p1)).status, 402);
  });
  await test('browser cannot claim payment', async () => {
    const r = await call(`/api/purchases/${p1.id}/status?status=Paid`, { cookie: p1.cookie });
    assert.equal(r.data.status, 'AWAITING_PAYMENT');
  });
  await test('Received shows processing and stays locked', async () => {
    await set(p1.hash, { status: 'Received' });
    assert.equal((await status(p1)).status, 'PROCESSING'); assert.equal((await download(p1)).status, 402);
  });
  await test('paid unlocks the correct file; repeats are safe', async () => {
    await set(p1.hash, { status: 'Paid' });
    const results = await Promise.all([status(p1), status(p1), status(p1)]);
    assert.ok(results.every((s) => s.canDownload));
    assert.equal((await download(p1)).data, 'CONTENT-A'); assert.equal((await download(p1)).data, 'CONTENT-A');
    assert.equal((await status(p1)).status, 'FULFILLED');
    const creatorSales = (await call('/api/creator/sales', { cookie: creator })).data.sales;
    assert.equal(
      creatorSales.filter((sale) => ['PAID_VERIFIED', 'FULFILLED'].includes(sale.status)).length,
      1
    );
  });
  await test('late Expired response cannot overwrite a paid purchase', async () => {
    await set(p1.hash, { status: 'Expired' });
    assert.equal((await download(p1)).status, 200);
  });
  await test('payment for A does not unlock B; second purchase gets its own invoice', async () => {
    const p2 = await buy(b);
    assert.notEqual(p2.hash, p1.hash); assert.equal((await download(p2)).status, 402);
    assert.equal((await download(p2, p1.cookie)).status, 404);
  });
  await test('no cookie or wrong key cannot download or claim', async () => {
    assert.equal((await download(p1, '')).status, 404);
    assert.equal((await call(`/api/purchases/${p1.id}/claim`, { body: { key: 'wrong' } })).status, 404);
    const claimed = await call(`/api/purchases/${p1.id}/claim`, { body: { key: p1.key } });
    assert.equal((await download(p1, claimed.cookie)).status, 200);
  });
  await test('wrong amount never unlocks', async () => {
    const p = await buy(a); await set(p.hash, { status: 'Paid', amount: '0x1' });
    assert.equal((await status(p)).status, 'FAILED'); assert.equal((await download(p)).status, 402);
  });
  await test('wrong payee never unlocks', async () => {
    const p = await buy(a);
    await set(p.hash, {
      status: 'Paid',
      payee_public_key: '02' + '11'.repeat(32),
    });
    assert.equal((await status(p)).status, 'FAILED');
    assert.equal((await download(p)).status, 402);
  });

  await test('missing payee never unlocks', async () => {
    const p = await buy(a);
    await set(p.hash, { status: 'Paid', remove_payee: true });
    assert.equal((await status(p)).status, 'FAILED');
    assert.equal((await download(p)).status, 402);
  });

  for (const [node, expected] of [['Expired', 'EXPIRED'], ['Cancelled', 'FAILED']]) {
    await test(`${node} invoice stays locked`, async () => {
      const p = await buy(a); await set(p.hash, { status: node });
      assert.equal((await status(p)).status, expected); assert.equal((await download(p)).status, 402);
    });
  }
  await test('unpublished product cannot be bought, but past buyers keep access', async () => {
    await call(`/api/products/${a}`, { cookie: creator, method: 'PATCH', body: { published: false } });
    assert.equal((await call(`/api/products/${a}/purchase`, { method: 'POST' })).status, 404);
    assert.equal((await download(p1)).data, 'CONTENT-A');
  });
  await test('node outage: clear errors, nothing unlocks, recovers', async () => {
    const p = await buy(b);
    await stopChild(fake);
    const s = await status(p);
    assert.equal(s.nodeError, true); assert.equal(s.status, 'AWAITING_PAYMENT');
    assert.equal((await download(p)).status, 402);
    assert.equal((await call(`/api/products/${b}/purchase`, { method: 'POST' })).status, 503);
    assert.equal((await call('/api/health')).status, 503);
    assert.equal((await download(p1)).status, 200);
    fake = startFake();
    await waitForFake(fake);
    assert.equal((await call('/api/health')).status, 200);
  });
} finally {
  app.kill(); fake.kill(); fs.rmSync(dataDir, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} FAILED` : '\nAll tests passed');
process.exit(failed ? 1 : 0);
