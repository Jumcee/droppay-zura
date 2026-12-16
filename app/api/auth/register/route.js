import { get, run } from '@/lib/db';
import { hashPassword, newId, startSession } from '@/lib/auth';
import { HttpError, json, rateLimit, route } from '@/lib/http';

export const POST = route(async (req) => {
  rateLimit(req, 'register', 5);
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  const name = String(b.displayName || '').trim();
  const slug = String(b.storeSlug || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (password.length < 8 || password.length > 200) throw new HttpError(400, 'Password must be at least 8 characters.');
  if (name.length < 2 || name.length > 60) throw new HttpError(400, 'Display name must be 2 to 60 characters.');
  if (!/^[a-z0-9-]{3,30}$/.test(slug)) throw new HttpError(400, 'Store link must be 3 to 30 letters, numbers or hyphens.');
  if (get('SELECT 1 FROM users WHERE email = ?', email)) throw new HttpError(409, 'That email is already registered.');
  if (get('SELECT 1 FROM users WHERE store_slug = ?', slug)) throw new HttpError(409, 'That store link is taken.');
  const id = newId();
  run('INSERT INTO users (id,email,password_hash,display_name,bio,store_slug,created_at) VALUES (?,?,?,?,?,?,?)',
    id, email, hashPassword(password), name, String(b.bio || '').trim().slice(0, 500), slug, Date.now());
  await startSession(id);
  return json({ ok: true }, 201);
});
