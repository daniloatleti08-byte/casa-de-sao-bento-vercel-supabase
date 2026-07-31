import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../lib/server/auth.ts';
import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { getSupabaseClient } from '../../lib/server/supabaseClient.ts';
import { normalizeLifeRulePayload } from '../../lib/server/services/prayerLifecycle.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const allowedMethods = ['GET', 'POST', 'PUT', 'PATCH'];
  if (!allowedMethods.includes(req.method || '')) {
    res.setHeader('Allow', allowedMethods.join(', '));
    return res
      .status(405)
      .json({ success: false, error: 'Método não permitido.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const admin = getSupabaseAdmin();
      const { data: rules, error } = await admin
        .from('life_rules')
        .select('*, life_rule_items(*)')
        .eq('user_id', user.id)
        .in('status', ['active', 'paused'])
        .order('updated_at', { ascending: false })
        .limit(10)
        .order('position', {
          referencedTable: 'life_rule_items',
          ascending: true,
        });

      if (error) throw error;
      const rule =
        rules?.find((candidate) => candidate.status === 'active')
        || rules?.[0]
        || null;
      return res.status(200).json({ success: true, data: rule || null });
    } catch {
      console.error('[Get Life Rule] Erro não classificado');
      return res.status(500).json({
        success: false,
        error: 'Não foi possível carregar sua Regra de Vida.',
      });
    }
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const payload = normalizeLifeRulePayload(req.body);

    try {
      const supabase = getSupabaseClient(req.headers.authorization);
      const { data: ruleId, error } = await supabase.rpc('save_life_rule', {
        p_name: payload.name,
        p_preferred_period: payload.preferred_period,
        p_preferred_time: payload.preferred_time,
        p_estimated_minutes: payload.estimated_minutes,
        p_items: payload.items,
      });

      if (error) throw error;
      return res.status(200).json({
        success: true,
        data: { id: ruleId, saved_at: new Date().toISOString() },
      });
    } catch {
      console.error('[Save Life Rule] Erro não classificado');
      return res.status(500).json({
        success: false,
        error: 'Não foi possível salvar sua Regra de Vida.',
      });
    }
  }

  if (req.method === 'PATCH') {
    const status = String(req.body?.status || '');
    if (!['active', 'paused'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Estado da Regra de Vida inválido.',
      });
    }

    try {
      const supabase = getSupabaseClient(req.headers.authorization);
      const { data: ruleId, error } = await supabase.rpc('set_life_rule_status', {
        p_status: status,
      });
      if (error) {
        const notFound = error.message?.includes('LIFE_RULE_NOT_FOUND');
        return res.status(notFound ? 404 : 409).json({
          success: false,
          error: notFound
            ? 'Sua Regra de Vida ainda não foi criada.'
            : 'Não foi possível alterar sua Regra de Vida.',
        });
      }
      return res.status(200).json({
        success: true,
        data: { id: ruleId, status },
      });
    } catch {
      console.error('[Life Rule Status] Erro não classificado');
      return res.status(500).json({
        success: false,
        error: 'Não foi possível alterar sua Regra de Vida.',
      });
    }
  }

  return res.status(405).json({ success: false, error: 'Método não permitido.' });
}
