import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import {
  contentItemSchema,
  contentItemPatchSchema,
} from '../../../lib/server/validators/content.schema.ts';
import { uuidSchema } from '../../../lib/server/validators/common.schema.ts';
import { ContentRepository } from '../../../lib/server/repositories/ContentRepository.ts';
import { ContentService } from '../../../lib/server/services/contentService.ts';

const contentService = new ContentService(new ContentRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'PUT', 'PATCH', 'DELETE'].includes(req.method || '')) {
    res.setHeader('Allow', 'GET, PUT, PATCH, DELETE');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return;

  const { id } = req.query;
  const idValidation = uuidSchema.safeParse(id);
  
  if (!idValidation.success) {
    return res.status(400).json({ success: false, error: 'ID inválido' });
  }
  
  const contentId = idValidation.data;

  try {
    if (req.method === 'GET') {
      const item = await contentService.getById(contentId);
      if (!item) {
        return res.status(404).json({ success: false, error: 'Conteúdo não encontrado' });
      }
      return res.status(200).json({ success: true, data: item });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const schema = req.method === 'PATCH' ? contentItemPatchSchema : contentItemSchema;
      const parseResult = schema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Payload inválido', 
          details: parseResult.error.format() 
        });
      }

      const updated = await contentService.update(contentId, parseResult.data);
      return res.status(200).json({ success: true, data: updated });
    }

    if (req.method === 'DELETE') {
      const archived = await contentService.archive(contentId);
      return res.status(200).json({ success: true, data: archived });
    }
  } catch (error: any) {
    if (error.message === 'CONTENT_NOT_FOUND') {
      return res.status(404).json({ success: false, error: 'Conteúdo não encontrado' });
    }
    if (error.message === 'CONTENT_ARCHIVED') {
      return res.status(409).json({ success: false, error: 'Restaure o conteudo antes de editar.' });
    }
    if (error.message === 'INVALID_CONTENT_STATE') {
      return res.status(409).json({ success: false, error: 'Conteudo do Supabase precisa de um arquivo confirmado.' });
    }
    if (error.message === 'CONTENT_IN_USE') {
      return res.status(400).json({ success: false, error: 'Não é possível arquivar conteúdo em uso por uma trilha.' });
    }

    if (error.message === 'CONTENT_VERSION_CONFLICT') {
      return res.status(409).json({
        success: false,
        error: 'Conteúdo já utilizado não pode ser alterado. Crie uma nova versão.',
      });
    }
    if (error.message === 'EDITORIAL_NOT_READY') {
      return res.status(409).json({
        success: false,
        error: 'Complete autoria, fonte, direitos e revisão humana antes de aprovar ou publicar.',
      });
    }
    if (error.message === 'EDITORIAL_REVIEW_REQUIRED') {
      return res.status(409).json({
        success: false,
        error: 'A alteração criou uma nova versão em rascunho. Revise-a antes de publicar.',
      });
    }
    if (error.message === 'EDITORIAL_STATUS_MANAGED') {
      return res.status(409).json({
        success: false,
        error: 'Publicação e arquivamento devem usar as ações próprias do editor.',
      });
    }

    console.error('[API Admin Content ID] Erro:', error);
    // TODO: Sentry.captureException(error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
