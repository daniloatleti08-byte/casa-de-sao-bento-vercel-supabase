/**
 * common.schema.ts — Schemas Zod reutilizáveis em toda a API.
 * Importar daqui ao invés de redefinir em cada arquivo.
 */
import { z } from 'zod';

/** UUID v4 válido */
export const uuidSchema = z.string().uuid({ message: 'ID inválido: deve ser um UUID.' });

/** Parâmetros de paginação opcionais */
export const paginationSchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 1))
    .pipe(z.number().int().min(1)),
  limit: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 20))
    .pipe(z.number().int().min(1).max(100)),
});

export type PaginationParams = z.infer<typeof paginationSchema>;

/** Bearer token extraído do header Authorization */
export const bearerTokenSchema = z
  .string()
  .min(1, 'Token ausente')
  .regex(/^[\w\-._~+/]+=*$/, 'Token malformado');

/** Filtro de status de assinatura */
export const subscriptionStatusSchema = z.enum([
  'trialing',
  'active',
  'expired',
  'canceled',
  'past_due',
  'refunded',
  'chargeback',
]);

/** Tags de perfil de oração */
export const prayerTagsSchema = z.array(z.string().min(1).max(50)).max(20);
