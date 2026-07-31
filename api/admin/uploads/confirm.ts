/**
 * POST /api/admin/uploads/confirm
 *
 * Confirma que o arquivo foi enviado ao Storage e cria/atualiza content_item.
 * Verifica existência do arquivo antes de persistir — evita registros fantasmas.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import {
  confirmUploadSchema,
  MIME_TO_FOLDER,
  ALLOWED_MIME_FLAT,
  AllowedMimeType,
} from '../../../lib/server/validators/upload.schema.ts';
import { StorageRepository } from '../../../lib/server/repositories/StorageRepository.ts';
import { UploadService } from '../../../lib/server/services/uploadService.ts';

const uploadService = new UploadService(new StorageRepository());

/** Deriva o MIME type a partir do storage_path (extensão do arquivo) */
function mimeFromPath(storagePath: string): AllowedMimeType | null {
  const ext = storagePath.split('.').pop()?.toLowerCase();
  const map: Record<string, AllowedMimeType> = {
    pdf: 'application/pdf',
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    wav: 'audio/wav',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  return ext ? (map[ext] ?? null) : null;
}

/** Valida que o storage_path está dentro de uma pasta permitida */
function isAllowedPath(storagePath: string): boolean {
  const allowedPrefixes = [
    'premium-content/pdfs/',
    'premium-content/audios/',
    'premium-content/images/',
    'premium-content/thumbnails/',
  ];
  return allowedPrefixes.some((prefix) => storagePath.startsWith(prefix));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return;

  const parseResult = confirmUploadSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      success: false,
      error: 'Payload inválido',
      details: parseResult.error.format(),
    });
  }

  const { storage_path } = parseResult.data;

  // Validar que o path está numa pasta autorizada
  if (!isAllowedPath(storage_path)) {
    return res.status(400).json({
      success: false,
      error: 'Caminho de armazenamento fora das pastas permitidas.',
    });
  }

  // Derivar MIME do path para revalidação
  const mimeType = mimeFromPath(storage_path);
  if (!mimeType) {
    return res.status(400).json({
      success: false,
      error: 'Extensão de arquivo não reconhecida no caminho informado.',
    });
  }

  try {
    const result = await uploadService.confirmUpload(storage_path, mimeType, parseResult.data);
    return res.status(201).json({ success: true, data: result });
  } catch (error: any) {
    if (error.message === 'FILE_NOT_FOUND_IN_STORAGE') {
      return res.status(400).json({
        success: false,
        error: 'Arquivo não encontrado no Storage. Faça o upload antes de confirmar.',
      });
    }
    if (error.message === 'CONTENT_VERSION_CONFLICT') {
      return res.status(409).json({
        success: false,
        error: 'Conteúdo já utilizado não pode ter o arquivo substituído. Crie uma nova versão.',
      });
    }
    console.error('[API Upload confirm] Erro:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}
