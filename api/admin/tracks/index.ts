import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import { trackSchema } from '../../../lib/server/validators/tracks.schema.ts';
import { TracksRepository } from '../../../lib/server/repositories/TracksRepository.ts';
import { TracksService } from '../../../lib/server/services/tracksService.ts';

const tracksService = new TracksService(new TracksRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST'].includes(req.method || '')) {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return;

  try {
    if (req.method === 'GET') {
      const items = await tracksService.listAllTracks();
      return res.status(200).json({ success: true, data: items });
    }

    if (req.method === 'POST') {
      const parseResult = trackSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Payload inválido', 
          details: parseResult.error.format() 
        });
      }

      const created = await tracksService.createTrack(parseResult.data);
      return res.status(201).json({ success: true, data: created });
    }
  } catch (error: any) {
    if (error.message === 'CANNOT_PUBLISH_EMPTY_TRACK') {
      return res.status(409).json({ success: false, error: 'Não é possível publicar uma trilha incompleta.' });
    }
    console.error('[API Admin Tracks] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
