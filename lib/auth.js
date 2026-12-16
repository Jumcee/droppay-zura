import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { get, run } from './db.js';
import { HttpError } from './http.js';

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const newId = () => crypto.randomBytes(12).toString('hex');
export const newToken = () => crypto.randomBytes(32).toString('base64url');

export const cookieOptions = (maxAgeSeconds) => ({
  httpOnly: true, sameSite: 'lax', path: '/', maxAge: maxAgeSeconds,
  secure: (process.env.APP_BASE_URL || '').startsWith('https://'),
});

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}
export function checkPassword(password, stored) {
  const salt = stored.split(':')[0];
  return crypto.timingSafeEqual(Buffer.from(hashPassword(password, salt)), Buffer.from(stored));
}

export async function startSession(userId) {
  const token = newToken();
  const week = 7 * 24 * 3600;
  run('INSERT INTO sessions VALUES (?,?,?)', sha256(token), userId, Date.now() + week * 1000);
  (await cookies()).set('dp_session', token, cookieOptions(week));
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get('dp_session')?.value;
  if (token) run('DELETE FROM sessions WHERE token_hash = ?', sha256(token));
  jar.delete('dp_session');
}
export async function currentUser() {
  const token = (await cookies()).get('dp_session')?.value;
  if (!token) return null;
  return get(`SELECT u.id, u.email, u.display_name, u.bio, u.store_slug FROM sessions s
    JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`, sha256(token), Date.now()) || null;
}
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new HttpError(401, 'Please log in first.');
  return user;
}
