import Link from 'next/link';
import { AuthForm } from '@/components/forms';
export default function Page() { return <><h1>Log in</h1><AuthForm mode="login" /><p>New here? <Link href="/register">Create an account</Link></p></>; }
