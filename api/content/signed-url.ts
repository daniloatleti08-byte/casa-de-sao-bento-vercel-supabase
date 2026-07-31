/**
 * Compatibilidade temporária para o cliente antigo.
 *
 * A autorização é delegada ao mesmo AccessService usado por
 * GET /api/content/:id/access. Novos clientes devem usar o endpoint canônico.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../lib/server/auth.ts';
import { uuidSchema } from '../../lib/server/validators/common.schema.ts';
import { StorageRepository } from '../../lib/server/repositories/StorageRepository.ts';
import {
  AccessService,
  ContentAccessError,
} from '../../lib/server/services/accessService.ts';
import { enforceRateLimit } from '../../lib/server/rateLimit.js';

const accessService = new AccessService(new StorageRepository());

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Deprecation', 'true');
  res.setHeader('Link', '</api/content/{id}/access>; rel="successor-version"');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await requireUser(req, res);
  if (!user) return;
  if (
    !(await enforceRateLimit(req, res, {
      // Compartilha o orçamento do endpoint canônico para o legado não dobrar
      // a quantidade de URLs assinadas emitidas por usuário.
      route: 'content-access',
      identity: user.id,
      limit: 60,
      windowSeconds: 60,
      failureMode: 'closed',
    }))
  ) {
    return;
  }

  const contentId = uuidSchema.safeParse(req.body?.content_id);
  if (!contentId.success) {
    return res.status(422).json({ error: 'content_id inválido' });
  }

  try {
    const access = await accessService.getContentAccess(
      contentId.data,
      user.id,
    );

    if (access.type === 'vimeo') {
      return res.status(200).json({
        url: `https://player.vimeo.com/video/${access.external_video_id}`,
        type: access.content_type,
        provider: 'vimeo',
        expires_in: null,
      });
    }

    return res.status(200).json({
      url: access.signed_url,
      type: access.content_type,
      provider: 'supabase',
      expires_in: access.expires_in_seconds,
    });
  } catch (error: unknown) {
    if (error instanceof ContentAccessError) {
      if (error.code === 'CONTENT_NOT_FOUND') {
        return res.status(404).json({ error: 'Content not found' });
      }
      if (
        error.code === 'ACCESS_DENIED'
        || error.code === 'SUBSCRIPTION_EXPIRED'
      ) {
        return res.status(403).json({ error: 'Premium required' });
      }
      if (error.code === 'CONTENT_NOT_CONFIGURED') {
        return res.status(409).json({ error: 'Content not configured' });
      }
    }

    console.error('[Legacy Content Access] Erro não classificado');
    return res.status(500).json({ error: 'Could not create signed URL' });
  }
}
