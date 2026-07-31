import { getSupabaseAdmin } from '../../../lib/server/supabaseAdmin.js';
import {
  allowMethods,
  json,
  requireIntegrationSecret,
} from '../../../lib/server/http.js';
import {
  parseSubscriptionEvent,
} from '../../../lib/server/services/subscriptionEventService.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireIntegrationSecret(req, res)) return;

  const parsed = parseSubscriptionEvent(req.body);
  if (!parsed.success) {
    return json(res, 422, { error: parsed.error });
  }

  const event = parsed.value;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('process_subscription_event', {
    p_external_event_id: event.externalEventId,
    p_event_type: event.eventType,
    p_user_id: event.userId,
    p_customer_email: event.customerEmail,
    p_order_id: event.orderId,
    p_subscription_id: event.subscriptionId,
    p_current_period_start: event.currentPeriodStart,
    p_current_period_end: event.currentPeriodEnd,
    p_event_created_at: event.eventCreatedAt,
    p_payload: event.payload,
  });

  if (error) {
    console.error(
      '[Webhook subscription-event] Falha na RPC',
      error.code || 'unknown',
    );
    return json(res, 500, {
      error: 'Could not process subscription event',
      retryable: true,
    });
  }

  if (!data?.success) {
    const retryable = data?.retryable === true;
    const status =
      data?.code === 'SUBSCRIPTION_NOT_FOUND'
        ? 409
        : retryable
          ? 422
          : 400;
    return json(res, status, {
      error: data?.code || 'Subscription event rejected',
      retryable,
    });
  }

  return json(res, 200, {
    success: true,
    already_processed: data.already_processed === true,
    ignored_out_of_order: data.ignored_out_of_order === true,
    ignored_invalid_transition: data.ignored_invalid_transition === true,
    ignored_different_subscription:
      data.ignored_different_subscription === true,
    subscription_id: data.subscription_id ?? null,
    status: data.status ?? null,
  });
}
