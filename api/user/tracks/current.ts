import { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin } from '../../../lib/server/supabaseAdmin.js';
import { requireUser } from '../../../lib/server/auth.ts';
import { getSupabaseClient } from '../../../lib/server/supabaseClient.ts';
import {
  decidePremiumAccess,
  type SubscriptionEntitlement,
} from '../../../lib/server/services/entitlement.ts';
import {
  rankTrack,
  recommendationFor,
  type TrackCandidate,
} from '../../../lib/server/services/prayerLifecycle.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Método não permitido.' });
  }

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const adminClient = getSupabaseAdmin();
    const [
      { data: subscription, error: subscriptionError },
      { data: profile, error: profileError },
    ] = await Promise.all([
      adminClient
        .from('subscriptions')
        .select('status, trial_ends_at, current_period_end')
        .eq('user_id', user.id)
        .maybeSingle(),
      adminClient
        .from('profiles')
        .select('prayer_tags, goals, practices')
        .eq('id', user.id)
        .maybeSingle(),
    ]);

    if (subscriptionError) throw subscriptionError;
    if (profileError) throw profileError;

    const premium = decidePremiumAccess(
      subscription as SubscriptionEntitlement | null,
    ).allowed;
    const prayerTags = [
      ...(profile?.prayer_tags || []),
      ...(profile?.goals || []),
      ...(profile?.practices || []),
    ];

    const { data: openProgressRows, error: progressError } = await adminClient
      .from('user_track_progress')
      .select('*')
      .eq('user_id', user.id)
      .in('status', ['in_progress', 'paused'])
      .order('last_accessed_at', { ascending: false })
      .limit(1);

    if (progressError) throw progressError;

    let progress = openProgressRows?.[0] || null;
    let recommendationReason = progress?.recommendation_reason || '';

    if (!progress) {
      const [
        { data: history, error: historyError },
        { data: tracks, error: tracksError },
      ] = await Promise.all([
        adminClient
          .from('user_track_history')
          .select('track_id')
          .eq('user_id', user.id),
        adminClient
          .from('prayer_tracks')
          .select('id, title, tags, is_premium, display_order, version')
          .eq('active', true)
          .in('editorial_status', ['scheduled', 'published'])
          .is('archived_at', null)
          .not('published_at', 'is', null)
          .lte('published_at', new Date().toISOString())
          .order('display_order', { ascending: true }),
      ]);

      if (historyError) throw historyError;
      if (tracksError) throw tracksError;

      const completedIds = new Set((history || []).map((item) => item.track_id));
      const notCompleted = (tracks || []).filter((track) => !completedIds.has(track.id));
      const accessible = notCompleted.filter(
        (track) => premium || track.is_premium === false,
      );
      const ranked = [...accessible].sort(
        (a, b) =>
          rankTrack(b as TrackCandidate, prayerTags)
          - rankTrack(a as TrackCandidate, prayerTags),
      );
      const selected = ranked[0] as TrackCandidate | undefined;

      if (!selected) {
        const premiumAvailable = notCompleted.some(
          (track) => track.is_premium !== false,
        );
        return res.status(200).json({
          success: true,
          data: {
            state: premiumAvailable && !premium ? 'premium_available' : 'all_completed',
            progress: null,
            track: null,
            day: null,
            access: { premium, can_pray: false },
          },
        });
      }

      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ success: false, error: 'Não autorizado.' });
      }

      const supabase = getSupabaseClient(authHeader);
      const { error: startError } = await supabase.rpc('start_new_track', {
        p_new_track_id: selected.id,
      });

      recommendationReason = recommendationFor(selected, prayerTags);

      let createdProgress;
      let createdError;
      if (startError) {
        // Dois GETs concorrentes podem tentar iniciar o mesmo Caminho. A RPC
        // serializa o início; o perdedor reaproveita o progresso já criado.
        const concurrent = await adminClient
          .from('user_track_progress')
          .select('*')
          .eq('user_id', user.id)
          .in('status', ['in_progress', 'paused'])
          .order('last_accessed_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        createdProgress = concurrent.data;
        createdError = concurrent.error;
      } else {
        const created = await adminClient
          .from('user_track_progress')
          .update({ recommendation_reason: recommendationReason })
          .eq('user_id', user.id)
          .eq('track_id', selected.id)
          .in('status', ['in_progress', 'paused'])
          .select('*')
          .single();
        createdProgress = created.data;
        createdError = created.error;
      }

      if (createdError || !createdProgress) {
        if (startError?.message?.includes('PREMIUM_REQUIRED')) {
          return res.status(200).json({
            success: true,
            data: {
              state: 'premium_available',
              progress: null,
              track: null,
              day: null,
              access: { premium: false, can_pray: false },
            },
          });
        }
        console.error('[Created Track Progress Error]');
        return res.status(500).json({
          success: false,
          error: 'Não foi possível preparar o progresso deste Caminho.',
        });
      }

      if (startError) {
        recommendationReason = createdProgress.recommendation_reason || '';
      }
      progress = createdProgress;
    }

    const { data: trackData, error: trackError } = await adminClient
      .from('prayer_tracks')
      .select(
        'id, title, description, theme, tags, cover_url, display_order, is_premium, active, version, editorial_status, published_at, archived_at',
      )
      .eq('id', progress.track_id)
      .maybeSingle();

    if (trackError) throw trackError;
    if (
      !trackData
      || !trackData.active
      || !['scheduled', 'published'].includes(trackData.editorial_status)
      || !trackData.published_at
      || trackData.archived_at
      || Date.parse(trackData.published_at) > Date.now()
    ) {
      return res.status(404).json({
        success: false,
        error: 'Este Caminho não está mais disponível.',
      });
    }

    if (trackData.is_premium !== false && !premium) {
      return res.status(200).json({
        success: true,
        data: {
          state: 'locked',
          progress: {
            id: progress.id,
            track_id: progress.track_id,
            current_day: progress.current_day,
            status: progress.status,
          },
          track: {
            id: trackData.id,
            title: trackData.title,
            description: trackData.description,
            theme: trackData.theme,
            cover_url: trackData.cover_url,
            is_premium: true,
          },
          day: null,
          access: { premium: false, can_pray: false },
        },
      });
    }

    const { data: dayData, error: dayError } = await adminClient
      .from('prayer_track_days')
      .select('*')
      .eq('track_id', progress.track_id)
      .eq('day_number', progress.current_day)
      .is('archived_at', null)
      .maybeSingle();

    if (dayError) throw dayError;
    if (!dayData) {
      return res.status(404).json({
        success: false,
        error: 'O dia atual deste Caminho ainda não foi publicado.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        state: progress.status,
        progress,
        track: trackData,
        day: dayData,
        recommendation_reason: recommendationReason,
        access: { premium, can_pray: true },
      },
    });
  } catch {
    console.error('[User Current Track] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Não foi possível preparar seu Caminho agora.',
    });
  }
}
