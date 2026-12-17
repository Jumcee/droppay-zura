import Link from 'next/link';
export default function NotFound() {
  return <div className="narrow"><h1>We could not find that</h1><p>The product may have been hidden by its creator, or the link has a typo.</p><p><Link className="button" href="/">Browse resources</Link></p></div>;
}
