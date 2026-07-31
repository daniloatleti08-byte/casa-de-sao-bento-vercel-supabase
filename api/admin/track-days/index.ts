import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import { trackDaySchema } from '../../../lib/server/validators/tracks.schema.ts';
import { TracksRepository } from '../../../lib/server/repositories/TracksRepository.ts';
import { TracksService } from '../../../lib/server/services/tracksService.ts';

const tracksService = new TracksService(new TracksRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return;

  try {
    const parseResult = trackDaySchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Payload inválido', 
        details: parseResult.error.format() 
      });
    }

    const created = await tracksService.createDay(parseResult.data);
    return res.status(201).json({ success: true, data: created });

  } catch (error: any) {
    if (error.message === 'DAY_DUPLICATED') {
      return res.status(409).json({ success: false, error: 'Já existe um registro para este dia nesta trilha.' });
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
    console.error('[API Admin Track Days] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
