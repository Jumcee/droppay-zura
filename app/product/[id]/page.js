import Link from 'next/link';
import { notFound } from 'next/navigation';
import { get } from '@/lib/db';
import { publicProduct } from '@/lib/products';
import { BuyButton, CopyButton } from '@/components/forms';
import Cover from '@/components/Cover';

export default async function Product({ params }) {
  const row = get(`SELECT p.*, u.display_name, u.store_slug FROM products p JOIN users u ON u.id = p.creator_id
    WHERE p.id = ? AND p.published = 1`, (await params).id);
  if (!row) notFound();
  const p = publicProduct(row);
  return (
    <div className="split">
      <article style={{ overflowWrap: 'anywhere' }}>
        <h1>{p.title}</h1>
        <p>By <Link href={`/store/${row.store_slug}`}>{row.display_name}</Link></p>
        <h2>What you get</h2>
        <p style={{ whiteSpace: 'pre-wrap', maxWidth: '40em' }}>{p.description}</p>
        <CopyButton path={`/product/${p.id}`} label="Share this page" />
      </article>
      <aside className="panel stack">
        <Cover product={p} />
        <p className="big-price">{p.price} {p.asset}</p>
        <p className="hint">One {p.kind} file, {p.size}</p>
        <BuyButton productId={p.id} label={`Buy for ${p.price} ${p.asset}`} />
        <p className="hint">No account needed. You pay from a Fiber wallet or node on the CKB testnet, then download here.</p>
      </aside>
    </div>
  );
}
