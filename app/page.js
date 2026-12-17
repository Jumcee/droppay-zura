import Link from 'next/link';
import { all } from '@/lib/db';
import { publicProduct } from '@/lib/products';
import ProductCard from '@/components/ProductCard';
import Cover from '@/components/Cover';

export default function Home() {
  const products = all('SELECT * FROM products WHERE published = 1 ORDER BY created_at DESC LIMIT 8').map(publicProduct);
  return (
    <>
      <section className="hero">
        <div>
          <h1>Sell what you know. Get paid over Fiber.</h1>
          <p className="lead">Put your guides, checklists and starter code in one store. Share the link, and buyers download as soon as their payment is confirmed.</p>
          <div className="row start"><Link className="button" href="/register">Open your store</Link>{products.length > 0 && <a className="button secondary" href="#resources">Browse resources</a>}</div>
        </div>
        <div>
          <div className="fan">
            <Cover product={{ title: 'Security checklist', kind: 'PDF' }} />
            <Cover product={{ title: 'Foundry starter template', kind: 'ZIP' }} />
          </div>
          <p className="hint">Examples of what you could sell</p>
        </div>
      </section>
      <h2>How selling works</h2>
      <ol className="steps">
        <li><b>Add your file</b><p>Upload it and set a price in CKB.</p></li>
        <li><b>Share your link</b><p>Post your store where your community already is.</p></li>
        <li><b>Buyers pay and download</b><p>No screenshots to check and no files to send by hand.</p></li>
      </ol>
      <h2 id="resources">Latest resources</h2>
      {products.length ? <div className="shelf">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        : <div className="panel empty"><p>The shelf is empty. <Link href="/register">Be the first to publish.</Link></p></div>}
      <h2>Before you start</h2>
      <p className="muted">Buyers need no account, but they do need a Fiber wallet or node that can pay. In this early release, payments arrive at a node run by DropPay and automatic payouts to creators are not built yet.</p>
    </>
  );
}
