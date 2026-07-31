export type SubscriptionEntitlement = {
  status: string;
  trial_ends_at: string | null;
  current_period_end: string | null;
};

export type PremiumAccessDecision =
  | { allowed: true; source: 'trial' | 'subscription' }
  | {
      allowed: false;
      reason:
        | 'missing_subscription'
        | 'invalid_trial'
        | 'invalid_period'
        | 'terminal_status';
    };

function isFutureTimestamp(value: string | null | undefined, now: Date): boolean {
  if (!value) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > now.getTime();
}

/**
 * Espelho da função SQL public.has_premium_access.
 *
 * Acesso por período nunca é concedido isoladamente: o status também precisa
 * ser trialing ou active. Assim cancelamento, reembolso e chargeback revogam o
 * acesso mesmo que uma data antiga de término ainda esteja no futuro.
 */
export function decidePremiumAccess(
  subscription: SubscriptionEntitlement | null | undefined,
  now: Date = new Date(),
): PremiumAccessDecision {
  if (!subscription) {
    return { allowed: false, reason: 'missing_subscription' };
  }

  if (subscription.status === 'trialing') {
    return isFutureTimestamp(subscription.trial_ends_at, now)
      ? { allowed: true, source: 'trial' }
      : { allowed: false, reason: 'invalid_trial' };
  }

  if (subscription.status === 'active') {
    return isFutureTimestamp(subscription.current_period_end, now)
      ? { allowed: true, source: 'subscription' }
      : { allowed: false, reason: 'invalid_period' };
  }

  return { allowed: false, reason: 'terminal_status' };
}
