import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../../lib/server/auth.ts';
import { getSupabaseClient } from '../../../lib/server/supabaseClient.ts';
import { uuidSchema } from '../../../lib/server/validators/common.schema.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Método não permitido.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  const requestedTrackId = req.body?.track_id;
  const trackId =
    requestedTrackId === null
    || requestedTrackId === undefined
    || requestedTrackId === ''
      ? null
      : uuidSchema.safeParse(requestedTrackId);
  if (trackId && !trackId.success) {
    return res.status(400).json({ success: false, error: 'Caminho inválido.' });
  }

  try {
    const supabase = getSupabaseClient(req.headers.authorization);
    const { error } = await supabase.rpc('resume_track', {
      p_track_id: trackId?.data ?? null,
    });
    if (error) {
      const premiumRequired = error.message?.includes('PREMIUM_REQUIRED');
      return res.status(premiumRequired ? 403 : 409).json({
        success: false,
        error: premiumRequired
          ? 'Este Caminho faz parte do plano Premium.'
          : 'Este Caminho não está pausado ou não pertence à sua conta.',
      });
    }

    return res.status(200).json({
      success: true,
      data: { track_id: trackId?.data ?? null, status: 'in_progress' },
    });
  } catch {
    console.error('[Resume Track] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Não foi possível retomar este Caminho.',
    });
  }
}
