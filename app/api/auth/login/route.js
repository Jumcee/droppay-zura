import { get } from '@/lib/db';
import { checkPassword, startSession } from '@/lib/auth';
import { HttpError, json, rateLimit, route } from '@/lib/http';

export const POST = route(async (req) => {
  rateLimit(req, 'login', 10);
  const b = await req.json().catch(() => ({}));
  const user = get('SELECT * FROM users WHERE email = ?', String(b.email || '').trim().toLowerCase());
  if (!user || !checkPassword(String(b.password || ''), user.password_hash)) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  await startSession(user.id);
  return json({ ok: true });
});
