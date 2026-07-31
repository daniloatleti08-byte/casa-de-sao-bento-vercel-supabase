/**
 * DELETE /api/admin/uploads/:id
 *
 * Exclui fisicamente o arquivo e o registro de content_item.
 * Bloqueado se estiver vinculado a prayer_track_days.
 * Conteúdo arquivado pode manter o arquivo — este endpoint é para delete explícito.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import { uuidSchema } from '../../../lib/server/validators/common.schema.ts';
import { StorageRepository } from '../../../lib/server/repositories/StorageRepository.ts';
import { UploadService } from '../../../lib/server/services/uploadService.ts';

const uploadService = new UploadService(new StorageRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', 'DELETE');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return;

  const { id } = req.query;
  const idValidation = uuidSchema.safeParse(id);

  if (!idValidation.success) {
    return res.status(400).json({ success: false, error: 'ID inválido' });
  }

  try {
    await uploadService.deleteUpload(idValidation.data);
    return res.status(200).json({ success: true, message: 'Arquivo e registro removidos com sucesso.' });
  } catch (error: any) {
    if (error.message === 'CONTENT_NOT_FOUND') {
      return res.status(404).json({ success: false, error: 'Conteúdo não encontrado.' });
    }
    if (error.message === 'CONTENT_IN_USE') {
      return res.status(409).json({
        success: false,
        error: 'Conteúdo vinculado a uma trilha. Desvincule antes de excluir.',
      });
    }
    console.error('[API Upload delete] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
