/**
 * auth.ts — Helpers de autenticação e autorização para handlers TypeScript.
 *
 * Reutiliza o cliente Supabase Admin existente (lib/server/supabaseAdmin.js)
 * via importação dinâmica para não quebrar os imports .js existentes.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { config } from './config.ts';

/** Retorna um cliente Supabase Admin usando a service role key */
function getAdminClient() {
  return createClient(config.supabase.url, config.supabase.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type AuthenticatedUser = {
  id: string;
  email: string | undefined;
};

/**
 * Extrai e valida o Bearer token do header Authorization.
 * Retorna o usuário autenticado ou envia 401 e retorna null.
 */
export async function requireUser(
  req: VercelRequest,
  res: VercelResponse,
): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (!token) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return null;
  }

  const admin = getAdminClient();
  const { data, error } = await admin.auth.getUser(token);

  if (error || !data.user) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return null;
  }

  return { id: data.user.id, email: data.user.email };
}

/**
 * Valida o Bearer token E verifica se o usuário está na tabela admin_users.
 * Retorna o usuário ou envia 401/403 e retorna null.
 */
export async function requireAdminUser(
  req: VercelRequest,
  res: VercelResponse,
): Promise<AuthenticatedUser | null> {
  const user = await requireUser(req, res);
  if (!user) return null; // 401 já enviado

  const admin = getAdminClient();
  const { data } = await admin
    .from('admin_users')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!data) {
    res.status(403).json({ success: false, error: 'Forbidden' });
    return null;
  }

  return user;
}
