/**
 * api/admin/health.ts — Rota de verificação da infraestrutura da API Admin.
 *
 * GET /api/admin/health
 * - 401: sem token ou token inválido
 * - 403: token válido, mas usuário não é admin
 * - 200: administrador autenticado
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../lib/server/auth.ts';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  // Aceitar apenas GET
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  // Valida autenticação e permissão de administrador
  const user = await requireAdminUser(req, res);
  if (!user) return; // 401 ou 403 já enviado por requireAdminUser

  // TODO: Sentry.captureMessage('health check ok') — plugar quando Sentry for configurado

  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'casa-de-sao-bento-admin-api',
    },
  });
}
