import Link from 'next/link';
import { AuthForm } from '@/components/forms';
export default function Page() { return <div className="narrow"><h1>Welcome back</h1><AuthForm mode="login" /><p>New here? <Link href="/register">Open your store</Link></p></div>; }
