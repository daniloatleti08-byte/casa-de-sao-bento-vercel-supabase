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

  const trackId = uuidSchema.safeParse(req.body?.track_id);
  if (!trackId.success) {
    return res.status(400).json({ success: false, error: 'Caminho inválido.' });
  }

  try {
    const supabase = getSupabaseClient(req.headers.authorization);
    const { error } = await supabase.rpc('start_new_track', {
      p_new_track_id: trackId.data,
    });

    if (error) {
      const message = error.message || '';
      const premiumRequired = message.includes('PREMIUM_REQUIRED');
      const unavailable = message.includes('TRACK_NOT_AVAILABLE');
      const alreadyCompleted = message.includes('TRACK_ALREADY_COMPLETED');
      const status = premiumRequired ? 403 : unavailable ? 404 : 409;
      const publicMessage = premiumRequired
        ? 'Este Caminho faz parte do plano Premium.'
        : unavailable
          ? 'Este Caminho não está disponível.'
          : alreadyCompleted
            ? 'Este Caminho já foi concluído.'
            : 'Já existe um Caminho aberto ou não foi possível iniciar este Caminho.';
      return res.status(status).json({ success: false, error: publicMessage });
    }

    return res.status(201).json({
      success: true,
      data: { track_id: trackId.data, status: 'in_progress' },
    });
  } catch {
    console.error('[Start Track] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Não foi possível iniciar este Caminho.',
    });
  }
}
