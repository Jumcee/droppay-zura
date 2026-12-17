'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Cover from './Cover';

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
  const [show, setShow] = useState(false);
  const [slug, setSlug] = useState('');
  const [edited, setEdited] = useState(false);
  const toSlug = (v) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  const { busy, error, submit } = useSubmit(async (form) => {
    await call(`/api/auth/${mode}`, asJson('POST', Object.fromEntries(new FormData(form))));
    window.location.assign('/dashboard');
  });
  return (
    <form onSubmit={submit} className="panel">
      {register && <label>Your name or brand<input name="displayName" required minLength={2} maxLength={60} autoComplete="name" onChange={(e) => !edited && setSlug(toSlug(e.target.value))} /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password{register && <span className="hint">At least 8 characters</span>}<input name="password" type={show ? 'text' : 'password'} minLength={register ? 8 : 1} autoComplete={register ? 'new-password' : 'current-password'} required /></label>
      <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>
      {register && <>
        <label>Store address<span className="hint">Your link will be /store/{slug || 'your-name'}</span><input name="storeSlug" pattern="[a-z0-9\-]{3,30}" required value={slug} onChange={(e) => { setEdited(true); setSlug(e.target.value.toLowerCase()); }} /></label>
        <label>About you (optional)<textarea name="bio" maxLength={500} /></label>
      </>}
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : register ? 'Create my store' : 'Log in'}</button>
    </form>
  );
}

export function Logout() {
  return <button className="quiet" onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.assign('/'); }}>Log out</button>;
}

export function ProductForm({ product }) {
  const router = useRouter();
  const [title, setTitle] = useState(product?.title || '');
  const [price, setPrice] = useState(product?.price || '');
  const [cover, setCover] = useState(product?.cover || null);
  const [fileName, setFileName] = useState('');
  const { busy, error, submit } = useSubmit(async (form) => {
    await call(product ? `/api/products/${product.id}` : '/api/products', { method: product ? 'PATCH' : 'POST', body: new FormData(form) });
    router.push('/dashboard'); router.refresh();
  });
  const pickCover = (e) => setCover(e.target.files[0] ? URL.createObjectURL(e.target.files[0]) : product?.cover || null);
  return (
    <div className="split">
      <form onSubmit={submit} className="panel">
        <label>Title<input name="title" required minLength={3} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Smart contract security checklist" /></label>
        <label>What will the buyer get?<textarea name="description" required minLength={10} maxLength={4000} defaultValue={product?.description} placeholder="Say who it is for, what is inside and what they will be able to do after." /></label>
        <label>Price in CKB<input name="price" inputMode="decimal" required pattern="\d{1,8}(\.\d{1,8})?" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="1" /></label>
        <input type="hidden" name="asset" value="CKB" />
        <label className="drop">{product ? 'Replace the file (optional)' : 'The file you are selling'}<span className="hint">PDF, ZIP, EPUB, MD or TXT, up to 25 MB. Only buyers who paid can download it.</span>
          <input name="file" type="file" accept=".pdf,.zip,.epub,.md,.txt" required={!product} onChange={(e) => setFileName(e.target.files[0]?.name || '')} /></label>
        <label className="drop">Cover image (optional)<span className="hint">PNG, JPEG or WebP, up to 2 MB. Without one we make a cover from your title.</span>
          <input name="cover" type="file" accept="image/png,image/jpeg,image/webp" onChange={pickCover} /></label>
        <label className="check"><input type="checkbox" name="publish" defaultChecked={product ? product.published : true} />Show this in my store</label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row start"><button disabled={busy}>{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</button><a href="/dashboard">Cancel</a></div>
      </form>
      <aside className="preview">
        <p className="hint">How buyers will see it</p>
        <Cover product={{ title: title || 'Your title', cover, kind: fileName.split('.').pop()?.toUpperCase() || product?.kind || 'FILE' }} />
        <p className="price">{price || '0'} CKB</p>
      </aside>
    </div>
  );
}

export function CopyButton({ path, label = 'Copy link' }) {
  const [msg, setMsg] = useState('');
  async function copy() {
    const url = `${window.location.origin}${path}`;
    try { await navigator.clipboard.writeText(url); setMsg('Copied'); setTimeout(() => setMsg(''), 2000); }
    catch { setMsg(url); }
  }
  return <span className="copy"><button type="button" className="secondary" onClick={copy}>{msg === 'Copied' ? 'Copied' : label}</button>{msg && msg !== 'Copied' && <span className="code">{msg}</span>}</span>;
}

export function ProductActions({ id, published }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  async function toggle() {
    try { await call(`/api/products/${id}`, asJson('PATCH', { published: !published })); setMsg(''); router.refresh(); }
    catch (e) { setMsg(e.message); }
  }
  return (
    <div className="row start">
      {published && <CopyButton path={`/product/${id}`} />}
      <a className="button quiet" href={`/dashboard/edit/${id}`}>Edit</a>
      <button className="quiet" onClick={toggle}>{published ? 'Hide' : 'Publish'}</button>
      <span role="status" className="error">{msg}</span>
    </div>
  );
}

export function BuyButton({ productId, label }) {
  const router = useRouter();
  const { busy, error, submit } = useSubmit(async () => {
    const { id, key } = await call(`/api/products/${productId}/purchase`, { method: 'POST' });
    router.push(`/purchases/${id}#key=${key}`);
  });
  return (
    <form onSubmit={submit}>
      <button className="wide" disabled={busy}>{busy ? 'Creating your invoice…' : label}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
