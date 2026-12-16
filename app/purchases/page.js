import Link from 'next/link';
import { cookies } from 'next/headers';
import { get } from '@/lib/db';
import { PAID, ownsPurchase } from '@/lib/purchases';
import { formatCkb } from '@/lib/money';

export default async function History() {
  const mine = (await cookies()).getAll()
    .filter((c) => c.name.startsWith('dp_p_'))
    .map((c) => { const p = get('SELECT * FROM purchases WHERE id = ?', c.name.slice(5)); return ownsPurchase(p, c.value) ? p : null; })
    .filter(Boolean).sort((a, b) => b.created_at - a.created_at);
  return (
    <>
      <h1>My purchases</h1>
      <p className="muted">Purchases made in this browser. On another device, open your saved purchase link.</p>
      <div className="stack">
        {!mine.length && <p>No purchases yet.</p>}
        {mine.map((p) => (
          <div className="card row" key={p.id}>
            <span><b>{p.product_title}</b><br /><span className="muted">{new Date(p.created_at).toISOString().slice(0, 10)}</span></span>
            <span>{formatCkb(p.expected_amount)} {p.asset}</span>
            <span className="badge">{p.status.replace('_', ' ')}</span>
            {PAID.includes(p.status) ? <a className="button" href={`/api/purchases/${p.id}/download`}>Download</a> : <Link href={`/purchases/${p.id}`}>View</Link>}
          </div>
        ))}
      </div>
    </>
  );
}
