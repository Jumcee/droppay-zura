import './globals.css';
import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { Logout } from '@/components/forms';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'DropPay', description: 'Sell downloadable resources for Fiber payments.' };

export default async function Layout({ children }) {
  const user = await currentUser();
  return (
    <html lang="en"><body>
      <header>
        <Link className="brand" href="/">DropPay</Link>
        <nav>
          <Link href="/purchases">My purchases</Link>
          {user ? <><Link href="/dashboard">Dashboard</Link><Logout /></>
            : <><Link href="/login">Log in</Link><Link className="button" href="/register">Start selling</Link></>}
        </nav>
      </header>
      <main>{children}</main>
      <footer>DropPay runs on the CKB testnet. Testnet CKB has no real-world value.</footer>
    </body></html>
  );
}
