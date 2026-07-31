import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../../lib/server/auth.ts';
import { getSupabaseClient } from '../../../lib/server/supabaseClient.ts';
import { uuidSchema } from '../../../lib/server/validators/common.schema.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (!['PATCH', 'POST'].includes(req.method || '')) {
    res.setHeader('Allow', 'PATCH, POST');
    return res.status(405).json({ success: false, error: 'Método não permitido.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  const stepIndex = Number(req.body?.step_index);
  if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex > 20) {
    return res.status(400).json({ success: false, error: 'Etapa inválida.' });
  }

  const updateIntention = Object.prototype.hasOwnProperty.call(
    req.body || {},
    'intention_id',
  );
  const rawIntentionId = updateIntention ? req.body?.intention_id : null;
  const intentionId =
    rawIntentionId === null
    || rawIntentionId === undefined
    || rawIntentionId === ''
      ? null
      : uuidSchema.safeParse(rawIntentionId);

  if (intentionId && !intentionId.success) {
    return res.status(400).json({ success: false, error: 'Intenção inválida.' });
  }

  const progressId = uuidSchema.safeParse(req.body?.progress_id);
  const trackId = uuidSchema.safeParse(req.body?.track_id);
  const day = Number(req.body?.day);
  const trackVersion = Number(req.body?.track_version);
  if (
    !progressId.success
    || !trackId.success
    || !Number.isInteger(day)
    || day < 1
    || day > 7
    || !Number.isInteger(trackVersion)
    || trackVersion < 1
  ) {
    return res.status(400).json({
      success: false,
      error: 'Identidade do progresso inválida.',
    });
  }

  try {
    const supabase = getSupabaseClient(req.headers.authorization);
    const { data, error } = await supabase.rpc('save_current_track_progress', {
      p_expected_progress_id: progressId.data,
      p_expected_track_id: trackId.data,
      p_expected_day: day,
      p_expected_track_version: trackVersion,
      p_step_index: stepIndex,
      p_update_intention: updateIntention,
      p_intention_id: intentionId?.data ?? null,
    });

    if (error) {
      const message = error.message || '';
      if (message.includes('PREMIUM_REQUIRED')) {
        return res.status(403).json({
          success: false,
          error: 'Seu acesso Premium precisa estar ativo para continuar.',
        });
      }
      if (message.includes('NO_ACTIVE_TRACK')) {
        return res.status(404).json({
          success: false,
          error: 'Você não possui um Caminho em andamento.',
        });
      }
      if (message.includes('STALE_TRACK_PROGRESS')) {
        return res.status(409).json({
          success: false,
          error:
            'Seu Caminho avançou em outro aparelho. Atualize para continuar.',
        });
      }
      if (message.includes('TRACK_NOT_AVAILABLE')) {
        return res.status(409).json({
          success: false,
          error: 'Este Caminho não está disponível neste momento.',
        });
      }

      const intentionUnavailable = message.includes('INTENTION_NOT_AVAILABLE');
      return res.status(409).json({
        success: false,
        error: intentionUnavailable
          ? 'Esta intenção não está disponível.'
          : 'Não foi possível salvar esta etapa.',
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch {
    console.error('[Save Track Progress] Erro não classificado');
    return res.status(500).json({
      success: false,
      error: 'Não foi possível salvar esta etapa.',
    });
  }
}
