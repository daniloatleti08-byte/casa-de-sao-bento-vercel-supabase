/**
 * GET /api/content/:id/access
 *
 * Endpoint canônico para mídia protegida. Retorna somente uma URL assinada
 * temporária ou um ID Vimeo validado; nunca retorna paths internos.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../../lib/server/auth.ts';
import { uuidSchema } from '../../../lib/server/validators/common.schema.ts';
import { StorageRepository } from '../../../lib/server/repositories/StorageRepository.ts';
import {
  AccessService,
  ContentAccessError,
} from '../../../lib/server/services/accessService.ts';
import { enforceRateLimit } from '../../../lib/server/rateLimit.js';

const accessService = new AccessService(new StorageRepository());

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireUser(req, res);
  if (!user) return;
  if (
    !(await enforceRateLimit(req, res, {
      route: 'content-access',
      identity: user.id,
      limit: 60,
      windowSeconds: 60,
      failureMode: 'closed',
    }))
  ) {
    return;
  }

  const idValidation = uuidSchema.safeParse(req.query.id);
  if (!idValidation.success) {
    return res.status(400).json({ success: false, error: 'ID inválido' });
  }

  try {
    const result = await accessService.getContentAccess(
      idValidation.data,
      user.id,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (error: unknown) {
    if (error instanceof ContentAccessError) {
      if (error.code === 'CONTENT_NOT_FOUND') {
        return res.status(404).json({
          success: false,
          error: 'Conteúdo não encontrado.',
        });
      }
      if (error.code === 'ACCESS_DENIED') {
        return res.status(403).json({
          success: false,
          error: 'Assinatura necessária para acessar este conteúdo.',
        });
      }
      if (error.code === 'SUBSCRIPTION_EXPIRED') {
        return res.status(403).json({
          success: false,
          error: 'Seu acesso expirou. Renove sua assinatura.',
        });
      }
      if (error.code === 'CONTENT_NOT_CONFIGURED') {
        return res.status(409).json({
          success: false,
          error: 'Conteúdo ainda não configurado.',
        });
      }
    }

    console.error('[API Content Access] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Erro interno no servidor',
    });
  }
}
