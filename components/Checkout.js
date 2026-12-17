'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const LABELS = {
  CREATED: 'Preparing your purchase', INVOICE_PENDING: 'Generating invoice', AWAITING_PAYMENT: 'Awaiting payment',
  PROCESSING: 'Payment processing', PAID_VERIFIED: 'Payment confirmed', FULFILLED: 'Payment confirmed',
  FAILED: 'Payment failed', EXPIRED: 'Invoice expired',
};
const WAITING = ['CREATED', 'INVOICE_PENDING', 'AWAITING_PAYMENT', 'PROCESSING'];

export default function Checkout({ id }) {
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState('');
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let stopped = false, timer;
    async function poll() {
      try {
        const res = await fetch(`/api/purchases/${id}/status`, { cache: 'no-store' });
        const body = await res.json();
        if (stopped) return;
        if (!res.ok) { setProblem(body.error); if (res.status === 404) return; }
        else {
          setData(body); setProblem('');
          if (!WAITING.includes(body.status)) return;
        }
      } catch { if (!stopped) setProblem('Cannot reach the server. Retrying…'); }
      if (!stopped) timer = setTimeout(poll, 3000);
    }
    async function start() {
      const key = new URLSearchParams(window.location.hash.slice(1)).get('key');
      if (key) await fetch(`/api/purchases/${id}/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).catch(() => {});
      poll();
    }
    start();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => { stopped = true; clearTimeout(timer); clearInterval(clock); };
  }, [id]);

  useEffect(() => { if (data?.invoice) QRCode.toDataURL(data.invoice, { width: 440, margin: 2 }).then(setQr).catch(() => setQr('')); }, [data?.invoice]);

  async function copy(text, label) {
    try { await navigator.clipboard.writeText(text); setCopied(`${label} copied`); }
    catch { setCopied('Copy failed. Select the text and copy it by hand.'); }
  }

  if (!data) return <p role="status" className={problem ? 'error' : ''}>{problem || 'Loading your purchase…'}</p>;
  const left = Math.max(0, Math.floor((data.expiresAt - now) / 1000));
  const simulated = data.invoice?.startsWith('SIMULATED');
  const command = `fnn-cli payment send_payment --invoice ${data.invoice}`;
  const dead = ['FAILED', 'EXPIRED'].includes(data.status);
  const step = data.canDownload ? 2 : data.status === 'PROCESSING' ? 1 : data.status === 'AWAITING_PAYMENT' ? 1 : 0;
  const heading = data.canDownload ? 'Payment received. Your file is ready.'
    : data.status === 'PROCESSING' ? 'We can see your payment'
    : data.status === 'EXPIRED' ? 'This invoice expired'
    : data.status === 'FAILED' ? 'This payment did not go through'
    : data.status === 'AWAITING_PAYMENT' ? `Pay ${data.amount} ${data.asset}` : LABELS[data.status];
  const copyLink = () => {
    const key = new URLSearchParams(window.location.hash.slice(1)).get('key');
    if (key) copy(window.location.href, 'Purchase link'); else setCopied('Use the link you saved when you bought this.');
  };

  return (
    <div className="stack narrow" style={{ maxWidth: 520 }}>
      {simulated && <p className="notice"><b>SIMULATED PAYMENT.</b> This invoice comes from a test stand-in. No Fiber transaction will happen.</p>}
      <div><h1>{heading}</h1><p className="muted">{data.title}, {data.amount} {data.asset}</p></div>
      {!dead && <ol className="progress">{['Invoice', 'Pay', 'Download'].map((name, i) =>
        <li key={name} className={i < step || (data.canDownload && i === 2) ? 'done' : i === step ? 'now' : ''}>{name}</li>)}</ol>}
      <span className="hint" role="status">{LABELS[data.status]}</span>
      {(data.nodeError || problem) && <p className="notice bad" role="alert">{problem || 'We cannot reach the payment node right now. If you already paid, do not pay again. This page keeps checking.'}</p>}

      {data.status === 'AWAITING_PAYMENT' && <div className="panel stack">
        <p>Scan the code or copy the invoice into your Fiber wallet. This page updates by itself.</p>
        {qr && <img className="qr" src={qr} alt="QR code of the Fiber invoice" />}
        <div className="code">{data.invoice}</div>
        <button className="wide" onClick={() => copy(data.invoice, 'Invoice')}>Copy invoice</button>
        <details><summary>Paying from your own node?</summary>
          <p className="hint">Run this on the sending node. Check the options against your version of fnn-cli.</p>
          <div className="code">{command}</div>
          <p><button className="quiet" onClick={() => copy(command, 'Command')}>Copy command</button></p>
        </details>
        <p className="notice">Expires in <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>. Pay only once.</p>
      </div>}

      {data.status === 'PROCESSING' && <p className="notice">Waiting for it to settle. Keep this page open and do not pay again.</p>}
      {data.canDownload && <a className="button wide" href={`/api/purchases/${id}/download`}>Download your file</a>}
      {dead && <div className="notice bad">{data.detail ? `${data.detail}. ` : ''}Nothing can be downloaded from this invoice. If money left your wallet, contact the creator before paying again.</div>}
      {dead && <a className="button wide" href="/">Find the product again</a>}

      {!dead && <div className="panel stack">
        <p className="hint"><b>Save your purchase link</b> to get back here on another device. Keep it private, because anyone with it can download the file.</p>
        <button className="secondary" onClick={copyLink}>Copy purchase link</button>
      </div>}
      <p className="hint" role="status">{copied}</p>
    </div>
  );
}
