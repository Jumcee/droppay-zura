import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export const json = (data, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

// Wraps a route: consistent errors, plus a same-origin check on anything that changes state.
export function route(handler) {
  return async (req, ctx) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const origin = req.headers.get('origin');
        if (origin) {
          const allowed = [req.headers.get('host')];
          if (process.env.APP_BASE_URL) allowed.push(new URL(process.env.APP_BASE_URL).host);
          if (!allowed.includes(new URL(origin).host)) throw new HttpError(403, 'Cross-origin request refused');
        }
      }
      return await handler(req, ctx ? await ctx.params : {});
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  };
}

const hits = new Map();
export function rateLimit(req, name, max, windowMs = 60_000) {
  // x-forwarded-for is only meaningful behind your own proxy or tunnel.
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const key = `${name}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, 'Too many attempts. Wait a minute and try again.');
  recent.push(now);
  hits.set(key, recent);
}
