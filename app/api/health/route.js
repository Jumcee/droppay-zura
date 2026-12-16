import { get } from '@/lib/db';
import { json, route } from '@/lib/http';
import { nodeInfo } from '@/lib/fiber';

export const GET = route(async () => {
  let database = false, fiber = false;
  try { database = Boolean(get('SELECT 1 AS ok')); } catch (e) { console.error(e.message); }
  try { await nodeInfo(); fiber = true; } catch (e) { console.error(e.message); }
  return json({ database, fiber }, database && fiber ? 200 : 503);
});
