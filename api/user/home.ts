import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../lib/server/auth.ts';
import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { summarizeRecentCompletions } from '../../lib/server/services/homeService.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res
      .status(405)
      .json({ success: false, error: 'Método não permitido.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const admin = getSupabaseAdmin();
    const recentCutoff = new Date(Date.now() - 9 * 24 * 60 * 60 * 1000);

    const [
      lifeRuleResult,
      recentCompletionsResult,
      totalDaysResult,
      completedTracksResult,
    ] = await Promise.all([
      admin
        .from('life_rules')
        .select('*, life_rule_items(*)')
        .eq('user_id', user.id)
        .in('status', ['active', 'paused'])
        .order('updated_at', { ascending: false })
        .limit(10)
        .order('position', {
          referencedTable: 'life_rule_items',
          ascending: true,
        }),
      admin
        .from('user_track_day_completions')
        .select('completed_at')
        .eq('user_id', user.id)
        .gte('completed_at', recentCutoff.toISOString())
        .order('completed_at', { ascending: false })
        .limit(30),
      admin
        .from('user_track_day_completions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id),
      admin
        .from('user_track_history')
        .select('track_id', { count: 'exact', head: true })
        .eq('user_id', user.id),
    ]);

    const firstError = [
      lifeRuleResult.error,
      recentCompletionsResult.error,
      totalDaysResult.error,
      completedTracksResult.error,
    ].find(Boolean);
    if (firstError) throw firstError;

    const rules = lifeRuleResult.data || [];
    const lifeRule =
      rules.find((candidate) => candidate.status === 'active')
      || rules[0]
      || null;
    const recent = summarizeRecentCompletions(
      recentCompletionsResult.data || [],
    );

    return res.status(200).json({
      success: true,
      data: {
        life_rule: lifeRule,
        progress: {
          ...recent,
          total_days: totalDaysResult.count || 0,
          completed_tracks: completedTracksResult.count || 0,
        },
      },
    });
  } catch {
    console.error('[User Home] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Não foi possível preparar o início agora.',
    });
  }
}
