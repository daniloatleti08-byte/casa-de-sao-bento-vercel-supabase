import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../lib/server/auth.ts';
import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';

const TARGET_TYPES = new Set(['content', 'track', 'prayer', 'intention']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await requireUser(req, res);
  if (!user) return;

  const admin = getSupabaseAdmin();

  try {
    if (req.method === 'GET') {
      const { data, error } = await admin
        .from('user_favorites')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json({ success: true, data: data || [] });
    }

    if (req.method === 'POST') {
      const targetType = String(req.body?.target_type || '');
      const targetId = String(req.body?.target_id || '').trim();
      if (!TARGET_TYPES.has(targetType) || !targetId || targetId.length > 200) {
        return res.status(400).json({ success: false, error: 'Favorito inválido.' });
      }

      const { data, error } = await admin
        .from('user_favorites')
        .upsert(
          {
            user_id: user.id,
            target_type: targetType,
            target_id: targetId,
            title_snapshot: String(req.body?.title || '').trim().slice(0, 200),
            metadata: req.body?.metadata && typeof req.body.metadata === 'object'
              ? req.body.metadata
              : {},
          },
          { onConflict: 'user_id,target_type,target_id' },
        )
        .select('*')
        .single();
      if (error) throw error;
      return res.status(200).json({ success: true, data });
    }

    if (req.method === 'DELETE') {
      const targetType = String(req.body?.target_type || req.query?.target_type || '');
      const targetId = String(req.body?.target_id || req.query?.target_id || '');
      if (!TARGET_TYPES.has(targetType) || !targetId) {
        return res.status(400).json({ success: false, error: 'Favorito inválido.' });
      }

      const { error } = await admin
        .from('user_favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('target_type', targetType)
        .eq('target_id', targetId);
      if (error) throw error;
      return res.status(200).json({ success: true, data: { removed: true } });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ success: false, error: 'Método não permitido.' });
  } catch (error) {
    console.error('[User Favorites]', error);
    return res.status(500).json({
      success: false,
      error: 'Não foi possível atualizar seus favoritos.',
    });
  }
}
