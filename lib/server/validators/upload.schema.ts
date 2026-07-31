/**
 * upload.schema.ts — Validação Zod para upload e acesso de mídias Premium.
 *
 * BFRI: -2 (Alto risco operacional — validações estritas obrigatórias)
 * Nunca aceitar MIME ou caminho direto do cliente sem validação aqui.
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Configuração centralizada de tipos e limites
// ---------------------------------------------------------------------------

export const ALLOWED_MIME_TYPES = {
  pdf: ['application/pdf'] as const,
  audio: ['audio/mpeg', 'audio/mp4', 'audio/wav'] as const,
  image: ['image/jpeg', 'image/png', 'image/webp'] as const,
} as const;

export type AllowedContentCategory = keyof typeof ALLOWED_MIME_TYPES;

export const ALLOWED_MIME_FLAT = [
  ...ALLOWED_MIME_TYPES.pdf,
  ...ALLOWED_MIME_TYPES.audio,
  ...ALLOWED_MIME_TYPES.image,
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_FLAT)[number];

/** Mapeamento MIME → pasta do bucket */
export const MIME_TO_FOLDER: Record<AllowedMimeType, string> = {
  'application/pdf': 'premium-content/pdfs',
  'audio/mpeg': 'premium-content/audios',
  'audio/mp4': 'premium-content/audios',
  'audio/wav': 'premium-content/audios',
  'image/jpeg': 'premium-content/images',
  'image/png': 'premium-content/images',
  'image/webp': 'premium-content/images',
};

/** Mapeamento MIME → content_type do banco */
export const MIME_TO_CONTENT_TYPE: Record<AllowedMimeType, 'pdf' | 'audio' | 'image'> = {
  'application/pdf': 'pdf',
  'audio/mpeg': 'audio',
  'audio/mp4': 'audio',
  'audio/wav': 'audio',
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
};

/** Limites de tamanho em bytes */
export const SIZE_LIMITS: Record<'pdf' | 'audio' | 'image', number> = {
  pdf: 30 * 1024 * 1024,    // 30 MB
  audio: 80 * 1024 * 1024,  // 80 MB
  image: 5 * 1024 * 1024,   // 5 MB
};

/** Extensões permitidas por MIME */
export const MIME_TO_EXTENSION: Record<AllowedMimeType, string> = {
  'application/pdf': 'pdf',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// ---------------------------------------------------------------------------
// Schemas Zod
// ---------------------------------------------------------------------------

/** POST /api/admin/uploads/signed-url */
export const signedUrlRequestSchema = z.object({
  /** Nome do arquivo para validar a extensão real */
  file_name: z.string().min(1, 'Nome do arquivo é obrigatório'),
  /** MIME type declarado pelo cliente — validado antes de gerar a URL */
  mime_type: z.enum(ALLOWED_MIME_FLAT as unknown as [AllowedMimeType, ...AllowedMimeType[]]),
  /** Tamanho em bytes declarado pelo cliente */
  file_size: z.number()
    .int('Tamanho deve ser inteiro')
    .min(1, 'Arquivo não pode ter tamanho zero'),
  /** Título do content_item a ser criado após confirmação */
  title: z.string().min(1).max(255),
  /** Descrição opcional */
  description: z.string().max(1000).optional(),
  /** Se for thumbnail (pasta separada) */
  is_thumbnail: z.boolean().optional().default(false),
}).refine(data => {
  const contentType = MIME_TO_CONTENT_TYPE[data.mime_type];
  return data.file_size <= SIZE_LIMITS[contentType];
}, {
  message: 'Arquivo excede o limite de tamanho permitido para este tipo.',
  path: ['file_size'],
}).refine(data => {
  // Extrai a extensão do arquivo
  const ext = data.file_name.split('.').pop()?.toLowerCase();
  
  // Mapa de extensões válidas para cada MIME
  const mimeExtMap: Record<string, string[]> = {
    'application/pdf': ['pdf'],
    'audio/mpeg': ['mp3'],
    'audio/mp4': ['m4a'],
    'audio/wav': ['wav'],
    'image/jpeg': ['jpg', 'jpeg'],
    'image/png': ['png'],
    'image/webp': ['webp'],
  };

  const allowedExts = mimeExtMap[data.mime_type] || [];
  return ext && allowedExts.includes(ext);
}, {
  message: 'Extensão do arquivo não corresponde ao tipo de mídia ou não é permitida.',
  path: ['file_name'],
});

export type SignedUrlRequest = z.infer<typeof signedUrlRequestSchema>;

/** POST /api/admin/uploads/confirm */
export const confirmUploadSchema = z.object({
  /** storage_path retornado pelo signed-url endpoint */
  storage_path: z.string().min(1),
  /** ID do content_item a atualizar (opcional — se ausente, cria novo) */
  content_item_id: z.string().uuid().optional(),
  /** Metadados adicionais para o content_item */
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  is_premium: z.boolean().optional().default(true),
  is_thumbnail: z.boolean().optional().default(false),
});

export type ConfirmUploadPayload = z.infer<typeof confirmUploadSchema>;

/** DELETE /api/admin/uploads/:id — valida o id via uuidSchema */

/** Registro Vimeo em content_items (sem upload físico) */
export const vimeoRegisterSchema = z.object({
  external_video_id: z
    .string()
    .min(1)
    .regex(/^\d{6,12}$/, 'ID do Vimeo deve conter apenas dígitos (6–12 caracteres).'),
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  thumbnail_path: z.string().optional(),
  is_premium: z.boolean().optional().default(true),
});

export type VimeoRegisterPayload = z.infer<typeof vimeoRegisterSchema>;
