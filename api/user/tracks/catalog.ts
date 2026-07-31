import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../../lib/server/auth.ts';
import { getSupabaseAdmin } from '../../../lib/server/supabaseAdmin.js';
import {
  decidePremiumAccess,
  type SubscriptionEntitlement,
} from '../../../lib/server/services/entitlement.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Método não permitido.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const admin = getSupabaseAdmin();
    const [
      { data: subscription, error: subscriptionError },
      { data: tracks, error },
      { data: history, error: historyError },
      { data: progressRows, error: progressError },
    ] = await Promise.all([
      admin
        .from('subscriptions')
        .select('status, trial_ends_at, current_period_end')
        .eq('user_id', user.id)
        .maybeSingle(),
      admin
        .from('prayer_tracks')
        .select(
          'id, title, description, theme, tags, cover_url, is_premium, display_order, version, published_at',
        )
        .eq('active', true)
        .in('editorial_status', ['scheduled', 'published'])
        .is('archived_at', null)
        .not('published_at', 'is', null)
        .lte('published_at', new Date().toISOString())
        .order('display_order', { ascending: true }),
      admin
        .from('user_track_history')
        .select('track_id, completed_at')
        .eq('user_id', user.id),
      admin
        .from('user_track_progress')
        .select('track_id, status, current_day, last_step_index')
        .eq('user_id', user.id)
        .in('status', ['in_progress', 'paused']),
    ]);

    if (subscriptionError) throw subscriptionError;
    if (error) throw error;
    if (historyError) throw historyError;
    if (progressError) throw progressError;

    const premium = decidePremiumAccess(
      subscription as SubscriptionEntitlement | null,
    ).allowed;
    const completed = new Map(
      (history || []).map((item) => [item.track_id, item.completed_at]),
    );
    const progress = new Map(
      (progressRows || []).map((item) => [item.track_id, item]),
    );

    const catalog = (tracks || []).map((track) => ({
      ...track,
      is_premium: track.is_premium !== false,
      locked: track.is_premium !== false && !premium,
      completed_at: completed.get(track.id) || null,
      progress: progress.get(track.id) || null,
    }));

    return res.status(200).json({
      success: true,
      data: { tracks: catalog, premium },
    });
  } catch {
    console.error('[Tracks Catalog] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Não foi possível carregar os Caminhos.',
    });
  }
}
