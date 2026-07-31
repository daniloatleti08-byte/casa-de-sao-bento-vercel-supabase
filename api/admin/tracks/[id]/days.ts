import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../../lib/server/auth.ts';
import { uuidSchema } from '../../../../lib/server/validators/common.schema.ts';
import { TracksRepository } from '../../../../lib/server/repositories/TracksRepository.ts';
import { TracksService } from '../../../../lib/server/services/tracksService.ts';

const tracksService = new TracksService(new TracksRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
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
    const days = await tracksService.listDaysByTrackId(trackId);
    return res.status(200).json({ success: true, data: days });
  } catch (error: any) {
    console.error('[API Admin Tracks Days] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
