import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import {
  trackSchema,
  trackPatchSchema,
} from '../../../lib/server/validators/tracks.schema.ts';
import { uuidSchema } from '../../../lib/server/validators/common.schema.ts';
import { TracksRepository } from '../../../lib/server/repositories/TracksRepository.ts';
import { TracksService } from '../../../lib/server/services/tracksService.ts';

const tracksService = new TracksService(new TracksRepository());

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
  
  const trackId = idValidation.data;

  try {
    if (req.method === 'GET') {
      const item = await tracksService.getTrackById(trackId);
      if (!item) {
        return res.status(404).json({ success: false, error: 'Trilha não encontrada' });
      }
      return res.status(200).json({ success: true, data: item });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const schema = req.method === 'PATCH' ? trackPatchSchema : trackSchema;
      const parseResult = schema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Payload inválido', 
          details: parseResult.error.format() 
        });
      }

      const updated = await tracksService.updateTrack(trackId, parseResult.data);
      return res.status(200).json({ success: true, data: updated });
    }

    if (req.method === 'DELETE') {
      const archived = await tracksService.archiveTrack(trackId);
      return res.status(200).json({ success: true, data: archived });
    }
  } catch (error: any) {
    if (error.message === 'TRACK_NOT_FOUND') {
      return res.status(404).json({ success: false, error: 'Trilha não encontrada' });
    }
    if (error.message === 'TRACK_VERSION_CONFLICT') {
      return res.status(409).json({ success: false, error: 'Trilha publicada e em uso. Crie uma nova versão.' });
    }
    if (error.message === 'TRACK_ARCHIVED') {
      return res.status(409).json({ success: false, error: 'Restaure a trilha antes de editar.' });
    }
    if (error.message === 'TRACK_NOT_PUBLISHED') {
      return res.status(409).json({ success: false, error: 'Publique a trilha antes de ativar.' });
    }
    if (error.message === 'TRACK_INCOMPLETE') {
      return res.status(409).json({ success: false, error: 'Não é possível publicar uma trilha sem 7 dias completos.' });
    }
    if (error.message === 'TRACK_IN_USE') {
      return res.status(409).json({ success: false, error: 'Trilha em uso não pode ser despublicada ou arquivada.' });
    }
    if (error.message === 'TRACK_DAYS_NOT_READY') {
      return res.status(409).json({
        success: false,
        error: 'Todos os sete dias precisam de preparação, reflexão, oração, prática e encerramento.',
      });
    }
    if (error.message === 'TRACK_MEDIA_NOT_READY') {
      return res.status(409).json({
        success: false,
        error: 'Uma mídia vinculada ainda não está publicada para a data deste Caminho.',
      });
    }
    if (error.message === 'FREE_TRACK_PREMIUM_MEDIA') {
      return res.status(409).json({
        success: false,
        error: 'Um Caminho gratuito não pode depender de mídia Premium.',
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

    console.error('[API Admin Tracks ID] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
