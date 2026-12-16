import Link from 'next/link';
export default function NotFound() {
  return <><h1>Not found</h1><p>This product or page does not exist, or is no longer published.</p><p><Link href="/">Go home</Link></p></>;
}
