import Link from 'next/link';
import { redirect } from 'next/navigation';
import { all } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { publicProduct } from '@/lib/products';
import { reconcileCreator } from '@/lib/purchases';
import { formatCkb } from '@/lib/money';
import { ProductActions } from '@/components/forms';

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) redirect('/login');
  await reconcileCreator(user.id);
  const products = all('SELECT * FROM products WHERE creator_id = ? ORDER BY created_at DESC', user.id).map(publicProduct);
  const sales = all('SELECT * FROM purchases WHERE creator_id = ? ORDER BY created_at DESC LIMIT 100', user.id);
  return (
    <>
      <div className="row"><h1>{user.display_name}</h1><Link className="button" href="/dashboard/new">New product</Link></div>
      <p>Your storefront: <Link href={`/store/${user.store_slug}`}>/store/{user.store_slug}</Link></p>
      <p className="muted">{products.filter((p) => p.published).length} published, {products.length - products.filter((p) => p.published).length} unpublished</p>
      <h2>Products</h2>
      <div className="stack">
        {!products.length && <p className="muted">No products yet.</p>}
        {products.map((p) => (
          <div className="card stack" key={p.id}>
            <div className="row"><b>{p.title}</b><span className="badge">{p.published ? 'Published' : 'Unpublished'}</span></div>
            <span>{p.price} {p.asset}</span>
            <ProductActions id={p.id} published={p.published} />
          </div>
        ))}
      </div>
      <h2>Purchases</h2>
      <div className="stack">
        {!sales.length && <p className="muted">No purchases yet.</p>}
        {sales.map((s) => (
          <div className="card row" key={s.id}>
            <span><b>{s.product_title}</b><br /><span className="muted">{new Date(s.created_at).toISOString().slice(0, 16).replace('T', ' ')} UTC</span></span>
            <span>{formatCkb(s.expected_amount)} {s.asset}</span>
            <span className="badge">{s.status.replace('_', ' ')}</span>
          </div>
        ))}
      </div>
    </>
  );
}
