import { notFound } from 'next/navigation';
import { all, get } from '@/lib/db';
import { publicProduct } from '@/lib/products';
import ProductCard from '@/components/ProductCard';
import { CopyButton } from '@/components/forms';

export default async function Store({ params }) {
  const u = get('SELECT id, display_name, bio, store_slug FROM users WHERE store_slug = ?', (await params).slug);
  if (!u) notFound();
  const products = all('SELECT * FROM products WHERE creator_id = ? AND published = 1 ORDER BY created_at DESC', u.id).map(publicProduct);
  return (
    <>
      <div className="row"><h1>{u.display_name}</h1><CopyButton path={`/store/${u.store_slug}`} label="Share store" /></div>
      {u.bio && <p className="lead">{u.bio}</p>}
      <h2>{products.length === 1 ? '1 resource' : `${products.length} resources`}</h2>
      {products.length ? <div className="shelf">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        : <div className="panel empty"><p>Nothing here yet. Check back soon.</p></div>}
    </>
  );
}
