import crypto from 'node:crypto';
import { getSupabaseAdmin } from './supabaseAdmin.js';

export function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export function allowMethods(req, res, methods) {
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    json(res, 405, { error: 'Method not allowed' });
    return false;
  }
  return true;
}

export function requireIntegrationSecret(req, res) {
  const expected = process.env.N8N_INTEGRATION_SECRET || '';
  const header = req.headers.authorization || '';
  const provided = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!expected || !provided) {
    json(res, 401, { error: 'Unauthorized' });
    return false;
  }
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    json(res, 401, { error: 'Unauthorized' });
    return false;
  }
  return true;
}

export async function requireUser(req, res) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) { json(res, 401, { error: 'Unauthorized' }); return null; }
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) { json(res, 401, { error: 'Unauthorized' }); return null; }
  return data.user;
}

export async function requireAdminUser(req, res) {
  const user = await requireUser(req, res);
  if (!user) return null;
  const admin = getSupabaseAdmin();
  const { data } = await admin.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!data) { json(res, 403, { error: 'Forbidden' }); return null; }
  return user;
}
