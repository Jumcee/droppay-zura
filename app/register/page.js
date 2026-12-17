import Link from 'next/link';
import { AuthForm } from '@/components/forms';
export default function Page() { return <div className="narrow"><h1>Open your store</h1><AuthForm mode="register" /><p>Already selling? <Link href="/login">Log in</Link></p></div>; }
