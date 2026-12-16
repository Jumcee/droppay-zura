import Link from 'next/link';
import { notFound } from 'next/navigation';
import { get } from '@/lib/db';
import { publicProduct } from '@/lib/products';
import { BuyButton } from '@/components/forms';
export default async function Product({ params }) {
  const row = get(`SELECT p.*, u.display_name, u.store_slug FROM products p JOIN users u ON u.id = p.creator_id
    WHERE p.id = ? AND p.published = 1`, (await params).id);
  if (!row) notFound();
  const p = publicProduct(row);
  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      {p.cover && <img className="cover" src={p.cover} alt="" />}
      <h1>{p.title}</h1>
      <p>by <Link href={`/store/${row.store_slug}`}>{row.display_name}</Link></p>
      <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{p.description}</p>
      <p className="price">{p.price} {p.asset}</p>
      <p className="muted">You need a Fiber wallet or node on the CKB testnet to pay.</p>
      <BuyButton productId={p.id} />
    </div>
  );
}
