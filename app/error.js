'use client';
export default function Error({ reset }) {
  return <div className="stack"><h1>Something went wrong</h1><p>Please try again.</p><p><button onClick={reset}>Retry</button></p></div>;
}
