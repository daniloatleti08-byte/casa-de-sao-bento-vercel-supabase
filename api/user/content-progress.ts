import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { requireUser } from '../../lib/server/auth.ts';
import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { decidePremiumAccess } from '../../lib/server/services/entitlement.ts';
import { enforceRateLimit } from '../../lib/server/rateLimit.js';
import { canReadContent } from '../../lib/server/services/contentVisibility.ts';

const updateSchema = z.object({
  content_id: z.string().uuid(),
  progress_seconds: z.number().int().min(0).max(60 * 60 * 24 * 30).default(0),
  progress_percentage: z.number().min(0).max(100).default(0),
  completed: z.boolean().default(false),
});

type ContentRelation = {
  active: boolean;
  archived_at: string | null;
  published_at: string | null;
  editorial_status: string;
  is_premium: boolean | null;
};

type ProgressRpcResult = {
  success?: boolean;
  code?: string;
  data?: unknown;
} | null;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (!['GET', 'PATCH'].includes(req.method || '')) {
    res.setHeader('Allow', 'GET, PATCH');
    return res.status(405).json({
      success: false,
      error: 'Método não permitido.',
    });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  const admin = getSupabaseAdmin();

  try {
    if (req.method === 'GET') {
      if (
        !(await enforceRateLimit(req, res, {
          route: 'content-progress-read',
          identity: user.id,
          limit: 120,
          windowSeconds: 60,
          failureMode: 'open',
        }))
      ) {
        return;
      }

      const now = new Date();
      let query = admin
        .from('content_progress')
        .select(
          `content_id,progress_seconds,progress_percentage,completed,
          completed_at,last_accessed_at,
          content:content_items!inner(active,archived_at,published_at,editorial_status,is_premium)`,
        )
        .eq('user_id', user.id)
        .eq('content.active', true)
        .in('content.editorial_status', ['scheduled', 'published'])
        .is('content.archived_at', null)
        .not('content.published_at', 'is', null)
        .lte('content.published_at', now.toISOString())
        .order('last_accessed_at', { ascending: false });

      const contentId = req.query.content_id;
      if (contentId !== undefined) {
        const validation = typeof contentId === 'string'
          ? z.string().uuid().safeParse(contentId)
          : null;
        if (!validation?.success) {
          return res.status(400).json({
            success: false,
            error: 'Conteúdo inválido.',
          });
        }
        query = query.eq('content_id', validation.data);
      }

      const [
        { data, error },
        { data: subscription, error: subscriptionError },
      ] = await Promise.all([
        query,
        admin
          .from('subscriptions')
          .select('status,trial_ends_at,current_period_end')
          .eq('user_id', user.id)
          .maybeSingle(),
      ]);
      if (error) throw error;
      if (subscriptionError) throw subscriptionError;

      const premium = decidePremiumAccess(subscription, now).allowed;
      const visible = (data || []).flatMap((row) => {
        const relation = row.content as
          | ContentRelation
          | ContentRelation[]
          | null;
        const content = Array.isArray(relation) ? relation[0] : relation;
        if (!canReadContent(content, premium, now)) return [];

        const { content: _content, ...progress } = row;
        return [progress];
      });

      return res.status(200).json({ success: true, data: visible });
    }

    if (req.method === 'PATCH') {
      if (
        !(await enforceRateLimit(req, res, {
          route: 'content-progress-write',
          identity: user.id,
          limit: 120,
          windowSeconds: 60,
          failureMode: 'closed',
        }))
      ) {
        return;
      }

      const validation = updateSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          error: 'Progresso inválido.',
        });
      }

      const input = validation.data;
      const { data, error } = await admin.rpc('save_content_progress', {
        p_user_id: user.id,
        p_content_id: input.content_id,
        p_progress_seconds: input.progress_seconds,
        p_progress_percentage: input.progress_percentage,
        p_completed: input.completed,
      });
      if (error) throw error;

      const result = data as ProgressRpcResult;
      if (result?.success !== true && result?.code === 'CONTENT_NOT_FOUND') {
        return res.status(404).json({
          success: false,
          error: 'Conteúdo não encontrado.',
        });
      }
      if (result?.success !== true && result?.code === 'PREMIUM_REQUIRED') {
        return res.status(403).json({
          success: false,
          error: 'Assinatura necessária para salvar este progresso.',
        });
      }
      if (result?.success !== true && result?.code === 'INVALID_PROGRESS') {
        return res.status(400).json({
          success: false,
          error: 'Progresso inválido.',
        });
      }
      if (result?.success !== true || !result.data) {
        throw new Error('Invalid content progress RPC response');
      }

      return res.status(200).json({ success: true, data: result.data });
    }

    // O método já foi reduzido a GET | PATCH antes da autenticação.
    return res.status(405).end();
  } catch (error) {
    console.error('[Content Progress]', error);
    return res.status(500).json({
      success: false,
      error:
        req.method === 'GET'
          ? 'Não foi possível carregar seu progresso.'
          : 'Não foi possível salvar seu progresso.',
    });
  }
}
