import { z } from 'zod';
import {
  EDITORIAL_STATUSES,
  RIGHTS_STATUSES,
} from '../editorial.ts';

export const contentItemSchema = z.object({
  title: z.string().min(1, 'O título é obrigatório.').max(255),
  description: z.string().optional(),
  content_type: z.enum(['video', 'audio', 'pdf', 'image', 'text']),
  category: z.string().max(100).default(''),
  tags: z.array(z.string()).default([]),
  text_content: z.string().optional(),
  media_provider: z.enum(['supabase', 'vimeo']).default('supabase'),
  storage_path: z.string().optional(),
  external_video_id: z.string().optional(),
  external_url: z.string().url().optional().or(z.literal('')),
  thumbnail_path: z.string().optional(),
  duration_seconds: z.number().int().min(0).optional(),
  active: z.boolean().default(false),
  is_premium: z.boolean().default(false),
  version: z.number().int().min(1).default(1),
  published_at: z.string().datetime().optional().nullable(),
  author_name: z.string().max(255).default(''),
  source_reference: z.string().max(2000).default(''),
  rights_status: z.enum(RIGHTS_STATUSES).default('unverified'),
  rights_holder: z.string().max(255).default(''),
  license_name: z.string().max(255).default(''),
  reviewer_name: z.string().max(255).default(''),
  reviewed_at: z.string().datetime().nullable().default(null),
  review_notes: z.string().max(5000).default(''),
  editorial_status: z.enum(EDITORIAL_STATUSES).default('draft'),
}).strict().refine(data => {
  // Se for vídeo com vimeo, external_video_id é recomendado, mas vamos validar apenas coerência básica
  if (
    data.content_type !== 'text'
    && data.media_provider === 'supabase'
    && !data.storage_path
  ) {
    return false;
  }
  return true;
}, {
  message: 'Caminho de armazenamento obrigatório para provedor Supabase.',
  path: ['storage_path'],
});

export type ContentItemPayload = z.infer<typeof contentItemSchema>;

/**
 * Partial edit contract. Provider/file coherence is checked by the service
 * after this payload is merged with the persisted record.
 */
export const contentItemPatchSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  content_type: z.enum(['video', 'audio', 'pdf', 'image', 'text']).optional(),
  category: z.string().max(100).optional(),
  tags: z.array(z.string()).optional(),
  text_content: z.string().optional(),
  media_provider: z.enum(['supabase', 'vimeo']).optional(),
  storage_path: z.string().optional(),
  external_video_id: z.string().optional(),
  external_url: z.string().url().optional().or(z.literal('')),
  thumbnail_path: z.string().optional(),
  duration_seconds: z.number().int().min(0).optional().nullable(),
  active: z.boolean().optional(),
  is_premium: z.boolean().optional(),
  version: z.number().int().min(1).optional(),
  published_at: z.string().datetime().optional().nullable(),
  archived_at: z.string().datetime().optional().nullable(),
  author_name: z.string().max(255).optional(),
  source_reference: z.string().max(2000).optional(),
  rights_status: z.enum(RIGHTS_STATUSES).optional(),
  rights_holder: z.string().max(255).optional(),
  license_name: z.string().max(255).optional(),
  reviewer_name: z.string().max(255).optional(),
  reviewed_at: z.string().datetime().optional().nullable(),
  review_notes: z.string().max(5000).optional(),
  editorial_status: z.enum(EDITORIAL_STATUSES).optional(),
}).strict().refine((payload) => Object.keys(payload).length > 0, {
  message: 'Informe ao menos um campo para atualizar.',
});

export type ContentItemPatchPayload = z.infer<typeof contentItemPatchSchema>;
