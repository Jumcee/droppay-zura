import { notFound } from 'next/navigation';
import { all, get } from '@/lib/db';
import { publicProduct } from '@/lib/products';
import ProductCard from '@/components/ProductCard';
export default async function Store({ params }) {
  const u = get('SELECT id, display_name, bio FROM users WHERE store_slug = ?', (await params).slug);
  if (!u) notFound();
  const products = all('SELECT * FROM products WHERE creator_id = ? AND published = 1 ORDER BY created_at DESC', u.id).map(publicProduct);
  return (
    <>
      <h1>{u.display_name}</h1>
      <p className="muted">{u.bio}</p>
      {products.length ? <div className="grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        : <p>No products published yet.</p>}
    </>
  );
}
