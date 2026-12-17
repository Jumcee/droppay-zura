import Link from 'next/link';
import { redirect } from 'next/navigation';
import { all } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { publicProduct } from '@/lib/products';
import { PAID, reconcileCreator } from '@/lib/purchases';
import { formatCkb } from '@/lib/money';
import { STATUS } from '@/lib/status';
import { CopyButton, ProductActions } from '@/components/forms';
import Cover from '@/components/Cover';

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) redirect('/login');
  await reconcileCreator(user.id);
  const products = all('SELECT * FROM products WHERE creator_id = ? ORDER BY created_at DESC', user.id).map(publicProduct);
  // Totals come from every purchase; only the list below is limited.
  const every = all('SELECT product_id, expected_amount, status FROM purchases WHERE creator_id = ?', user.id);
  const recent = all('SELECT * FROM purchases WHERE creator_id = ? ORDER BY created_at DESC LIMIT 20', user.id);
  const paid = every.filter((s) => PAID.includes(s.status));
  const earned = paid.reduce((sum, s) => sum + BigInt(s.expected_amount), 0n);
  const waiting = every.filter((s) => ['AWAITING_PAYMENT', 'PROCESSING'].includes(s.status)).length;
  const live = products.filter((p) => p.published).length;
  const soldOf = (id) => paid.filter((s) => s.product_id === id).length;

  return (
    <>
      <div className="row"><h1>Hello, {user.display_name}</h1><Link className="button" href="/dashboard/new">Add product</Link></div>

      <div className="share row">
        <div>
          <b>{live ? 'Your store is ready to share' : 'Publish a product before you share your store'}</b><br />
          <Link href={`/store/${user.store_slug}`}>View your store at /store/{user.store_slug}</Link>
        </div>
        {live > 0 && <CopyButton path={`/store/${user.store_slug}`} label="Copy store link" />}
      </div>

      <dl className="stats">
        <div><dt>CKB from paid sales</dt><dd>{formatCkb(earned)}</dd></div>
        <div><dt>Paid sales</dt><dd>{paid.length}</dd></div>
        <div><dt>Waiting for payment</dt><dd>{waiting}</dd></div>
        <div><dt>Products in your store</dt><dd>{live}</dd></div>
      </dl>
      <p className="hint">Payments are held by DropPay&apos;s node. Automatic payouts are not built yet.</p>

      <h2>Your products</h2>
      <div className="list">
        {!products.length && <div className="empty"><p><b>Add your first product</b></p><p className="muted">A PDF of your notes or a ZIP of starter code is enough to begin.</p><Link className="button" href="/dashboard/new">Add product</Link></div>}
        {products.map((p) => (
          <div className="item" key={p.id}>
            <Cover product={p} />
            <div><b>{p.title}</b><br /><span className="hint">{p.price} {p.asset}, {soldOf(p.id)} sold</span> <span className={`badge ${p.published ? 'good' : ''}`}>{p.published ? 'In store' : 'Hidden'}</span></div>
            <ProductActions id={p.id} published={p.published} />
          </div>
        ))}
      </div>

      <h2>Recent purchases</h2>
      <div className="list">
        {!recent.length && <div className="empty"><p className="muted">Purchases appear here as soon as someone clicks Buy.</p></div>}
        {recent.map((s) => (
          <div className="item sale" key={s.id}>
            <div><b>{s.product_title}</b><br /><span className="hint">{new Date(s.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })} UTC</span></div>
            <span className="price">{formatCkb(s.expected_amount)} {s.asset}</span>
            <span className={`badge ${STATUS[s.status][1]}`}>{STATUS[s.status][0]}</span>
          </div>
        ))}
      </div>
    </>
  );
}
