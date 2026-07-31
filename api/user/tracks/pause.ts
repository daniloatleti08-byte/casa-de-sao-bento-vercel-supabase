import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../../lib/server/auth.ts';
import { getSupabaseClient } from '../../../lib/server/supabaseClient.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Método não permitido.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const supabase = getSupabaseClient(req.headers.authorization);
    const { error } = await supabase.rpc('pause_current_track');
    if (error) {
      return res.status(409).json({
        success: false,
        error: 'Não há um Caminho ativo para pausar.',
      });
    }

    return res.status(200).json({ success: true, data: { status: 'paused' } });
  } catch {
    console.error('[Pause Track] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Não foi possível pausar este Caminho.',
    });
  }
}
