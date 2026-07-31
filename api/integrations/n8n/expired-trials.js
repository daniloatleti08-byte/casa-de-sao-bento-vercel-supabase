import { getSupabaseAdmin } from '../../../lib/server/supabaseAdmin.js';
import { allowMethods, json, requireIntegrationSecret } from '../../../lib/server/http.js';

const DEFAULT_LEASE_SECONDS = 600;
const MIN_LEASE_SECONDS = 60;
const MAX_LEASE_SECONDS = 3600;
const MAX_CLAIMS = 200;

export function trialNotificationLeaseSeconds(value) {
  const parsed = Number.parseInt(String(value || ''), 10);
  if (!Number.isInteger(parsed)) return DEFAULT_LEASE_SECONDS;
  return Math.min(Math.max(parsed, MIN_LEASE_SECONDS), MAX_LEASE_SECONDS);
}

export function createExpiredTrialsHandler({
  getAdmin = getSupabaseAdmin,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (!allowMethods(req, res, ['GET'])) return;
    if (!requireIntegrationSecret(req, res)) return;

    const checkoutBase = String(process.env.CAKTO_CHECKOUT_URL || '').trim();
    let checkoutBaseUrl;
    try {
      checkoutBaseUrl = new URL(checkoutBase);
      if (checkoutBaseUrl.protocol !== 'https:' || !checkoutBaseUrl.hostname) {
        throw new Error('HTTPS checkout URL required');
      }
    } catch {
      return json(res, 503, {
        error: 'Checkout integration is not configured',
      });
    }

    const leaseSeconds = trialNotificationLeaseSeconds(
      process.env.N8N_TRIAL_NOTIFICATION_LEASE_SECONDS,
    );
    const supabase = getAdmin();
    const { data: claims, error } = await supabase.rpc(
      'claim_expired_trial_notifications',
      {
        p_limit: MAX_CLAIMS,
        p_lease_seconds: leaseSeconds,
      },
    );
    if (error) {
      console.error(
        '[N8N expired-trials] Could not claim deliveries',
        error.code || 'unknown',
      );
      return json(res, 500, {
        error: 'Could not claim expired trials',
        retryable: true,
      });
    }

    if (!Array.isArray(claims)) {
      return json(res, 500, {
        error: 'Could not claim expired trials',
        retryable: true,
      });
    }

    const results = claims.map((claim) => {
      const telefone = `${claim.wa_country || '55'}${claim.wa_ddd || ''}${claim.wa_number || ''}`
        .replace(/\D/g, '');
      const checkoutUrl = new URL(checkoutBaseUrl.toString());
      checkoutUrl.searchParams.set('sck', claim.user_id);
      checkoutUrl.searchParams.set('email', claim.customer_email || '');
      checkoutUrl.searchParams.set('name', claim.first_name || '');

      return {
        subscription_id: claim.subscription_id,
        user_id: claim.user_id,
        first_name: claim.first_name || '',
        customer_email: claim.customer_email || '',
        telefone,
        trial_ends_at: claim.trial_ends_at,
        checkout_url: checkoutUrl.toString(),
        claim_token: claim.claim_token,
        claimed_at: claim.claimed_at,
        lease_until: claim.lease_until,
        attempt_count: claim.attempt_count,
        idempotency_key: `trial-expiry:${claim.subscription_id}`,
      };
    });

    return json(res, 200, {
      claims: results,
      delivery_contract: {
        callback_path: '/api/integrations/n8n/trial-notified',
        required_fields: ['subscription_id', 'claim_token', 'status'],
        idempotency_key_field: 'idempotency_key',
        outcomes: {
          sent: {
            action: 'acknowledge_delivery',
            optional_fields: ['sent_at', 'message_id'],
          },
          retry: {
            action: 'release_claim',
            optional_fields: ['error_code'],
          },
        },
      },
    });
  };
}

export default createExpiredTrialsHandler();
