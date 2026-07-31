import { getSupabaseAdmin } from '../../../lib/server/supabaseAdmin.js';
import { allowMethods, json, requireIntegrationSecret } from '../../../lib/server/http.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KNOWN_RESULTS = new Set([
  'acknowledged',
  'already_acknowledged',
  'retry_released',
  'already_released',
  'no_longer_trialing',
  'stale_claim',
  'not_found',
]);

function optionalText(value, maximumLength) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > maximumLength) return undefined;
  return value;
}

function optionalErrorCode(value) {
  if (value === undefined || value === null || value === '') return null;
  if (
    typeof value !== 'string'
    || !/^[A-Za-z0-9_.:-]{1,80}$/.test(value)
  ) {
    return undefined;
  }
  return value;
}

export function parseTrialNotificationCallback(body) {
  const {
    subscription_id: subscriptionId,
    claim_token: claimToken,
    sent_at: sentAtValue,
    message_id: messageIdValue,
    status,
    error_code: deliveryErrorCodeValue,
  } = body || {};

  if (
    typeof subscriptionId !== 'string'
    || !UUID_PATTERN.test(subscriptionId)
  ) {
    return { success: false, error: 'subscription_id must be a UUID' };
  }
  if (typeof claimToken !== 'string' || !UUID_PATTERN.test(claimToken)) {
    return { success: false, error: 'claim_token must be a UUID' };
  }
  if (status !== 'sent' && status !== 'retry') {
    return {
      success: false,
      error: 'status must be either sent or retry',
    };
  }

  const messageId = optionalText(messageIdValue, 512);
  if (messageId === undefined) {
    return { success: false, error: 'message_id must be a short string' };
  }
  const deliveryErrorCode = optionalErrorCode(deliveryErrorCodeValue);
  if (deliveryErrorCode === undefined) {
    return {
      success: false,
      error: 'error_code must contain only safe code characters',
    };
  }

  let sentAt = null;
  if (sentAtValue !== undefined && sentAtValue !== null && sentAtValue !== '') {
    if (typeof sentAtValue !== 'string') {
      return { success: false, error: 'sent_at must be an ISO timestamp' };
    }
    const timestamp = new Date(sentAtValue);
    if (Number.isNaN(timestamp.getTime())) {
      return { success: false, error: 'sent_at must be an ISO timestamp' };
    }
    sentAt = timestamp.toISOString();
  }

  return {
    success: true,
    value: {
      subscriptionId,
      claimToken,
      outcome: status,
      sentAt: status === 'sent' ? sentAt : null,
      messageId: status === 'sent' ? messageId : null,
      deliveryErrorCode: status === 'retry' ? deliveryErrorCode : null,
    },
  };
}

export function createTrialNotifiedHandler({
  getAdmin = getSupabaseAdmin,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (!allowMethods(req, res, ['POST'])) return;
    if (!requireIntegrationSecret(req, res)) return;

    const parsed = parseTrialNotificationCallback(req.body);
    if (!parsed.success) {
      return json(res, 422, { error: parsed.error, retryable: false });
    }

    const callback = parsed.value;
    const supabase = getAdmin();
    const { data, error } = await supabase.rpc(
      'complete_expired_trial_notification',
      {
        p_subscription_id: callback.subscriptionId,
        p_claim_token: callback.claimToken,
        p_outcome: callback.outcome,
        p_sent_at: callback.sentAt,
        p_message_id: callback.messageId,
        p_error_code: callback.deliveryErrorCode,
      },
    );

    if (error) {
      console.error(
        '[N8N trial-notified] Could not complete delivery',
        error.code || 'unknown',
      );
      return json(res, 500, {
        error: 'Could not complete trial notification',
        retryable: true,
      });
    }

    if (!data || !KNOWN_RESULTS.has(data.result)) {
      return json(res, 500, {
        error: 'Could not complete trial notification',
        retryable: true,
      });
    }

    if (data.result === 'not_found') {
      return json(res, 404, {
        success: false,
        applied: false,
        result: data.result,
        subscription_id: callback.subscriptionId,
        retryable: false,
      });
    }

    return json(res, 200, {
      success: true,
      applied: data.applied === true,
      result: data.result,
      subscription_id: data.subscription_id || callback.subscriptionId,
      current_status: data.current_status || null,
      retryable: false,
    });
  };
}

export default createTrialNotifiedHandler();
