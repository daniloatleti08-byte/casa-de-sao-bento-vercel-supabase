import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../lib/server/auth.ts';
import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { enforceRateLimit } from '../../lib/server/rateLimit.js';

type QueryResult = {
  data: unknown;
  error: { message?: string } | null;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Método não permitido.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;
  if (
    !(await enforceRateLimit(req, res, {
      route: 'account-export',
      identity: user.id,
      limit: 5,
      windowSeconds: 3600,
      failureMode: 'closed',
    }))
  ) {
    return;
  }

  try {
    const admin = getSupabaseAdmin();
    const queries: Record<string, PromiseLike<QueryResult>> = {
      profile: admin.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      subscription: admin
        .from('subscriptions')
        .select(
          'status,trial_started_at,trial_ends_at,current_period_end,canceled_at,created_at,updated_at',
        )
        .eq('user_id', user.id)
        .maybeSingle(),
      intentions: admin
        .from('prayer_intentions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      track_progress: admin
        .from('user_track_progress')
        .select('*')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false }),
      track_day_completions: admin
        .from('user_track_day_completions')
        .select('*')
        .eq('user_id', user.id)
        .order('completed_at', { ascending: false }),
      track_history: admin
        .from('user_track_history')
        .select('*')
        .eq('user_id', user.id)
        .order('completed_at', { ascending: false }),
      life_rules: admin
        .from('life_rules')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      life_rule_items: admin
        .from('life_rule_items')
        .select('*')
        .eq('user_id', user.id)
        .order('position', { ascending: true }),
      favorites: admin
        .from('user_favorites')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      content_progress: admin
        .from('content_progress')
        .select('*')
        .eq('user_id', user.id)
        .order('last_accessed_at', { ascending: false }),
      legacy_routine_completions: admin
        .from('routine_completions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false }),
      legacy_daily_routines: admin
        .from('user_daily_routines')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false }),
      legacy_favorites: admin
        .from('favorites')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    };

    const entries = await Promise.all(
      Object.entries(queries).map(async ([key, query]) => {
        const result = await query;
        if (result.error) {
          throw new Error(`Falha ao exportar ${key}: ${result.error.message || 'erro desconhecido'}`);
        }
        return [key, result.data] as const;
      }),
    );

    const exportedAt = new Date().toISOString();
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="casa-de-sao-bento-${exportedAt.slice(0, 10)}.json"`,
    );
    return res.status(200).json({
      success: true,
      data: {
        export_version: 1,
        exported_at: exportedAt,
        account: {
          id: user.id,
          email: user.email || null,
        },
        ...Object.fromEntries(entries),
      },
    });
  } catch (error) {
    console.error('[Account Export]', error);
    return res.status(500).json({
      success: false,
      error: 'Não foi possível preparar a exportação completa agora.',
    });
  }
}
