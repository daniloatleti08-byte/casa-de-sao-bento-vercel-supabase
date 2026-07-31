import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { allowMethods, json, requireUser } from '../../lib/server/http.js';
import {
  BillingCancellationError,
  cancelExternalSubscription,
} from '../../lib/server/services/billingCancellation.js';
import { enforceRateLimit } from '../../lib/server/rateLimit.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (!allowMethods(req, res, ['POST'])) return;
  const user = await requireUser(req, res);
  if (!user) return;
  if (
    !(await enforceRateLimit(req, res, {
      route: 'account-delete',
      identity: user.id,
      limit: 3,
      windowSeconds: 3600,
      failureMode: 'closed',
    }))
  ) {
    return;
  }

  const supabase = getSupabaseAdmin();
  const { data: subscription, error: subscriptionError } = await supabase
    .from('subscriptions')
    .select(
      'id,status,cakto_order_id,cakto_subscription_id,current_period_end',
    )
    .eq('user_id', user.id)
    .maybeSingle();

  if (subscriptionError) {
    return json(res, 503, {
      error: 'Could not verify billing state',
      retryable: true,
    });
  }

  try {
    const cancellation = await cancelExternalSubscription({
      subscription,
      userId: user.id,
    });

    if (subscription && !cancellation.skipped) {
      const { error: updateError } = await supabase
        .from('subscriptions')
        .update({
          status: 'canceled',
          canceled_at: new Date().toISOString(),
        })
        .eq('id', subscription.id);

      if (updateError) {
        return json(res, 503, {
          error: 'Cancellation confirmed; account deletion pending',
          retryable: true,
        });
      }
    }
  } catch (error) {
    if (error instanceof BillingCancellationError) {
      const configurationError = [
        'CANCELLATION_NOT_CONFIGURED',
        'INSECURE_CANCELLATION_ENDPOINT',
      ].includes(error.code);
      const inconsistentState = [
        'MISSING_EXTERNAL_SUBSCRIPTION_ID',
        'UNKNOWN_BILLING_STATE',
      ].includes(error.code);

      return json(
        res,
        configurationError ? 503 : inconsistentState ? 409 : 502,
        {
          error: 'Subscription cancellation must be confirmed before deletion',
          code: error.code,
          retryable: error.retryable || configurationError,
        },
      );
    }

    console.error('[Account Delete] Falha não classificada no cancelamento');
    return json(res, 500, {
      error: 'Could not safely delete account',
      retryable: true,
    });
  }

  const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return json(res, 500, {
      error: 'Billing is safe, but account deletion failed',
      retryable: true,
    });
  }

  return json(res, 200, { success: true });
}
