import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import { trackDaySchema } from '../../../lib/server/validators/tracks.schema.ts';
import { uuidSchema } from '../../../lib/server/validators/common.schema.ts';
import { TracksRepository } from '../../../lib/server/repositories/TracksRepository.ts';
import { TracksService } from '../../../lib/server/services/tracksService.ts';

const tracksService = new TracksService(new TracksRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'PUT', 'DELETE'].includes(req.method || '')) {
    res.setHeader('Allow', 'GET, PUT, DELETE');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return;

  const { id } = req.query;
  const idValidation = uuidSchema.safeParse(id);
  
  if (!idValidation.success) {
    return res.status(400).json({ success: false, error: 'ID inválido' });
  }
  
  const dayId = idValidation.data;

  try {
    if (req.method === 'GET') {
      const item = await tracksService.getDayById(dayId);
      if (!item) {
        return res.status(404).json({ success: false, error: 'Dia não encontrado' });
      }
      return res.status(200).json({ success: true, data: item });
    }

    if (req.method === 'PUT') {
      const parseResult = trackDaySchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Payload inválido', 
          details: parseResult.error.format() 
        });
      }

      const updated = await tracksService.updateDay(dayId, parseResult.data);
      return res.status(200).json({ success: true, data: updated });
    }

    if (req.method === 'DELETE') {
      const archived = await tracksService.archiveDay(dayId);
      return res.status(200).json({ success: true, data: archived });
    }
  } catch (error: any) {
    if (error.message === 'DAY_NOT_FOUND') {
      return res.status(404).json({ success: false, error: 'Dia não encontrado' });
    }
    if (error.message === 'DAY_DUPLICATED') {
      return res.status(409).json({ success: false, error: 'Já existe um registro para este dia nesta trilha.' });
    }
    if (error.message === 'DAY_COMPLETED') {
      return res.status(409).json({ success: false, error: 'Não é possível arquivar um dia que já possui conclusões registradas pelos usuários.' });
    }
    if (error.message === 'TRACK_VERSION_CONFLICT') {
      return res.status(409).json({
        success: false,
        error: 'A trilha já possui jornada aberta ou concluída. Crie uma nova versão.',
      });
    }
    if (error.message === 'TRACK_PUBLISHED_IMMUTABLE') {
      return res.status(409).json({
        success: false,
        error: 'Despublique o Caminho e abra uma nova revisão antes de alterar os dias.',
      });
    }
    if (error.message.startsWith('INVALID_')) {
      return res.status(400).json({ success: false, error: 'O conteúdo vinculado não é do tipo correto.' });
    }

    console.error('[API Admin Track Days ID] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
