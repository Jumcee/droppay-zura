import Link from 'next/link';
import { cookies } from 'next/headers';
import { get } from '@/lib/db';
import { PAID, ownsPurchase } from '@/lib/purchases';
import { formatCkb } from '@/lib/money';
import { STATUS } from '@/lib/status';

export default async function History() {
  const mine = (await cookies()).getAll()
    .filter((c) => c.name.startsWith('dp_p_'))
    .map((c) => { const p = get('SELECT * FROM purchases WHERE id = ?', c.name.slice(5)); return ownsPurchase(p, c.value) ? p : null; })
    .filter(Boolean).sort((a, b) => b.created_at - a.created_at);
  return (
    <>
      <h1>My purchases</h1>
      <p className="muted">Bought in this browser. On another device, open the purchase link you saved.</p>
      <div className="list">
        {!mine.length && <div className="empty"><p>You have not bought anything in this browser yet.</p><Link className="button" href="/#resources">Browse resources</Link></div>}
        {mine.map((p) => (
          <div className="item sale" key={p.id}>
            <div><b>{p.product_title}</b><br /><span className="hint">{formatCkb(p.expected_amount)} {p.asset}</span></div>
            <span className={`badge ${STATUS[p.status][1]}`}>{STATUS[p.status][0]}</span>
            {PAID.includes(p.status) ? <a className="button" href={`/api/purchases/${p.id}/download`}>Download</a> : <Link className="button quiet" href={`/purchases/${p.id}`}>View</Link>}
          </div>
        ))}
      </div>
    </>
  );
}
