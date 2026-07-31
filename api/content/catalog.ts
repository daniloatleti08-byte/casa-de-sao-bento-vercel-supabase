import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../lib/server/auth.ts';
import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { decidePremiumAccess } from '../../lib/server/services/entitlement.ts';
import { enforceRateLimit } from '../../lib/server/rateLimit.js';
import {
  isPremiumContent,
  isPublishedContent,
} from '../../lib/server/services/contentVisibility.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({
      success: false,
      error: 'Método não permitido.',
    });
  }

  const user = await requireUser(req, res);
  if (!user) return;
  if (
    !(await enforceRateLimit(req, res, {
      route: 'content-catalog',
      identity: user.id,
      limit: 120,
      windowSeconds: 60,
      // O catálogo não emite mídia protegida. Se apenas o limitador falhar,
      // preservar esta leitura autenticada não amplia acesso.
      failureMode: 'open',
    }))
  ) {
    return;
  }

  try {
    const admin = getSupabaseAdmin();
    const now = new Date();
    const [
      { data: subscription, error: subscriptionError },
      { data: content, error: contentError },
      { data: favorites, error: favoritesError },
      { data: progressRows, error: progressError },
    ] = await Promise.all([
      admin
        .from('subscriptions')
        .select('status, trial_ends_at, current_period_end')
        .eq('user_id', user.id)
        .maybeSingle(),
      admin
        .from('content_items')
        .select(
          `id, title, description, content_type, category, text_content,
          duration_seconds, page_count, is_premium, display_order, published_at,
          active, archived_at, editorial_status`,
        )
        .eq('active', true)
        .in('editorial_status', ['scheduled', 'published'])
        .is('archived_at', null)
        .not('published_at', 'is', null)
        .lte('published_at', now.toISOString())
        .order('display_order', { ascending: true })
        .order('published_at', { ascending: false }),
      admin
        .from('user_favorites')
        .select('target_id')
        .eq('user_id', user.id)
        .eq('target_type', 'content'),
      admin
        .from('content_progress')
        .select(
          'content_id,progress_seconds,progress_percentage,completed,last_accessed_at',
        )
        .eq('user_id', user.id),
    ]);

    if (subscriptionError) throw subscriptionError;
    if (contentError) throw contentError;
    if (favoritesError) throw favoritesError;
    if (progressError) throw progressError;

    const premium = decidePremiumAccess(subscription, now).allowed;
    const favoriteIds = new Set((favorites || []).map((item) => item.target_id));
    const progressByContent = new Map(
      (progressRows || []).map((item) => [item.content_id, item]),
    );

    const items = (content || []).flatMap((item) => {
      if (!isPublishedContent(item, now)) return [];

      // Null legado deve falhar como Premium; tratá-lo como gratuito vazaria
      // o texto integral de um conteúdo cuja classificação está incompleta.
      const isPremium = isPremiumContent(item);
      const locked = isPremium && !premium;
      const {
        active: _active,
        archived_at: _archivedAt,
        editorial_status: _editorialStatus,
        ...publicItem
      } = item;
      return [{
        ...publicItem,
        is_premium: isPremium,
        text_content: locked ? '' : item.text_content,
        locked,
        favorited: favoriteIds.has(item.id),
        progress: progressByContent.get(item.id) || null,
      }];
    });

    return res.status(200).json({
      success: true,
      data: { items, premium },
    });
  } catch (error) {
    console.error('[Content Catalog]', error);
    return res.status(500).json({
      success: false,
      error: 'Não foi possível carregar a biblioteca.',
    });
  }
}
