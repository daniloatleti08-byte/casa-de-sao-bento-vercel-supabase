import { z } from 'zod';
import {
  EDITORIAL_STATUSES,
  RIGHTS_STATUSES,
} from '../editorial.ts';
import { uuidSchema } from './common.schema.ts';

export const trackSchema = z.object({
  title: z.string().min(1, 'O título é obrigatório.').max(255),
  description: z.string().optional(),
  theme: z.string().min(1, 'O tema é obrigatório.').max(255),
  tags: z.array(z.string()).default([]),
  cover_url: z.string().url('URL da capa inválida').optional().or(z.literal('')),
  active: z.boolean().default(false),
  is_premium: z.boolean().default(true),
  display_order: z.number().int().default(0),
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
}).strict();

export type TrackPayload = z.infer<typeof trackSchema>;

/**
 * Partial administrative updates intentionally have no defaults. This avoids
 * a publication-only PATCH resetting version, display order or access flags.
 */
export const trackPatchSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  theme: z.string().min(1).max(255).optional(),
  tags: z.array(z.string()).optional(),
  cover_url: z.string().url().optional().or(z.literal('')),
  active: z.boolean().optional(),
  is_premium: z.boolean().optional(),
  display_order: z.number().int().optional(),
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

export type TrackPatchPayload = z.infer<typeof trackPatchSchema>;

export const trackDaySchema = z.object({
  track_id: uuidSchema,
  day_number: z.number().int().min(1).max(7),
  title: z.string().min(1, 'O título do dia é obrigatório.'),
  introduction: z.string().optional().nullable(),
  scripture_reference: z.string().optional().nullable(),
  reflection: z.string().optional().nullable(),
  main_prayer: z.string().optional().nullable(),
  intention_prompt: z.string().optional().nullable(),
  spiritual_practice: z.string().optional().nullable(),
  closing_message: z.string().optional().nullable(),
  estimated_minutes: z.number().int().min(1).default(10),
  audio_content_id: uuidSchema.optional().nullable(),
  video_content_id: uuidSchema.optional().nullable(),
  pdf_content_id: uuidSchema.optional().nullable(),
}).strict();

export type TrackDayPayload = z.infer<typeof trackDaySchema>;
