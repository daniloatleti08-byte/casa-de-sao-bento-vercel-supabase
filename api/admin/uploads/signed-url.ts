/**
 * POST /api/admin/uploads/signed-url
 *
 * Valida tipo/tamanho e retorna uma signed upload URL temporária.
 * O cliente envia o arquivo diretamente ao Supabase Storage.
 * O path é gerado pelo servidor com UUID — nunca aceito do cliente.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import { signedUrlRequestSchema } from '../../../lib/server/validators/upload.schema.ts';
import { StorageRepository } from '../../../lib/server/repositories/StorageRepository.ts';
import { UploadService } from '../../../lib/server/services/uploadService.ts';

const uploadService = new UploadService(new StorageRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return;

  const parseResult = signedUrlRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      success: false,
      error: 'Payload inválido',
      details: parseResult.error.format(),
    });
  }

  try {
    const result = await uploadService.requestSignedUrl(parseResult.data);
    return res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    if (error.message === 'FILE_TOO_LARGE') {
      return res.status(400).json({ success: false, error: 'Arquivo excede o limite de tamanho.' });
    }
    console.error('[API Upload signed-url] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
