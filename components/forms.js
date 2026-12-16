'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

async function call(url, options) {
  let res;
  try { res = await fetch(url, options); } catch { throw new Error('Cannot reach the server. Check your connection.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
const asJson = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setError('');
    try { await action(form); } catch (err) { setError(err.message); setBusy(false); }
  }
  return { busy, error, submit };
}

export function AuthForm({ mode }) {
  const register = mode === 'register';
  const { busy, error, submit } = useSubmit(async (form) => {
    await call(`/api/auth/${mode}`, asJson('POST', Object.fromEntries(new FormData(form))));
    window.location.assign('/dashboard');
  });
  return (
    <form onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" minLength={register ? 8 : 1} autoComplete={register ? 'new-password' : 'current-password'} required /></label>
      {register && <>
        <label>Display name<input name="displayName" required minLength={2} maxLength={60} /></label>
        <label>Store link (letters, numbers, hyphens)<input name="storeSlug" pattern="[a-z0-9\-]{3,30}" required /></label>
        <label>About you<textarea name="bio" maxLength={500} /></label>
      </>}
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
    </form>
  );
}

export function Logout() {
  return <button className="secondary" onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.assign('/'); }}>Log out</button>;
}

export function ProductForm({ product }) {
  const router = useRouter();
  const { busy, error, submit } = useSubmit(async (form) => {
    await call(product ? `/api/products/${product.id}` : '/api/products', { method: product ? 'PATCH' : 'POST', body: new FormData(form) });
    router.push('/dashboard'); router.refresh();
  });
  return (
    <form onSubmit={submit}>
      <label>Title<input name="title" required minLength={3} maxLength={100} defaultValue={product?.title} /></label>
      <label>Description<textarea name="description" required minLength={10} maxLength={4000} defaultValue={product?.description} /></label>
      <label>Price<input name="price" inputMode="decimal" required pattern="\d{1,8}(\.\d{1,8})?" defaultValue={product?.price} placeholder="1" /></label>
      <label>Payment asset<select name="asset"><option value="CKB">CKB (testnet)</option></select></label>
      <label>Cover image (optional; PNG, JPEG or WebP, up to 2 MB)<input name="cover" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label>{product ? 'Replace file (optional)' : 'File to sell'} (PDF, ZIP, EPUB, MD or TXT, up to 25 MB)<input name="file" type="file" accept=".pdf,.zip,.epub,.md,.txt" required={!product} /></label>
      <label style={{ display: 'flex', gap: 8 }}><input style={{ width: 'auto' }} type="checkbox" name="publish" defaultChecked={product ? product.published : true} />Published (visible to buyers)</label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
    </form>
  );
}

export function ProductActions({ id, published }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  async function toggle() {
    try { await call(`/api/products/${id}`, asJson('PATCH', { published: !published })); setMsg(''); router.refresh(); }
    catch (e) { setMsg(e.message); }
  }
  async function copy() {
    const url = `${window.location.origin}/product/${id}`;
    try { await navigator.clipboard.writeText(url); setMsg('Link copied'); } catch { setMsg(url); }
  }
  return (
    <div className="row" style={{ justifyContent: 'flex-start' }}>
      <button className="secondary" onClick={toggle}>{published ? 'Unpublish' : 'Publish'}</button>
      {published && <button className="secondary" onClick={copy}>Copy link</button>}
      <a href={`/dashboard/edit/${id}`}>Edit</a>
      <span role="status">{msg}</span>
    </div>
  );
}

export function BuyButton({ productId }) {
  const router = useRouter();
  const { busy, error, submit } = useSubmit(async () => {
    const { id, key } = await call(`/api/products/${productId}/purchase`, { method: 'POST' });
    router.push(`/purchases/${id}#key=${key}`);
  });
  return (
    <form onSubmit={submit}>
      <button disabled={busy}>{busy ? 'Generating invoice…' : 'Buy with Fiber'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
