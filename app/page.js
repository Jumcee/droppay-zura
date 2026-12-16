import Link from 'next/link';
import { all } from '@/lib/db';
import { publicProduct } from '@/lib/products';
import ProductCard from '@/components/ProductCard';

export default function Home() {
  const products = all('SELECT * FROM products WHERE published = 1 ORDER BY created_at DESC LIMIT 6').map(publicProduct);
  return (
    <>
      <h1>Sell your guides and code.<br />Get paid over Fiber.</h1>
      <p className="muted">For Web3 educators and developers. Upload a file, set a price in CKB and share one link. The download unlocks after our Fiber node confirms payment.</p>
      <p><Link className="button" href="/register">Create your storefront</Link></p>
      <h2>How it works</h2>
      <div className="grid">
        <div className="card"><b>1. Publish</b><p>Upload a PDF, ZIP or notes and set a price.</p></div>
        <div className="card"><b>2. Share</b><p>Send your community the store or product link.</p></div>
        <div className="card"><b>3. Deliver</b><p>Buyers pay a Fiber invoice and download. No screenshots to check.</p></div>
      </div>
      <h2>For creators and buyers</h2>
      <div className="grid">
        <div className="card"><b>Creators</b><p>No payment code to write and no manual order handling.</p></div>
        <div className="card"><b>Buyers</b><p>No account needed. You do need a Fiber wallet or node that can pay.</p></div>
      </div>
      <h2>Latest resources</h2>
      {products.length ? <div className="grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        : <p className="muted">Nothing has been published yet.</p>}
      <p className="notice">Early release: payments arrive at a node run by DropPay. Automatic payouts to creators are not built yet.</p>
    </>
  );
}
