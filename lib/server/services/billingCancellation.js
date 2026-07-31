const TERMINAL_STATUSES = new Set([
  'canceled',
  'expired',
  'refunded',
  'chargeback',
]);
const BILLABLE_STATUSES = new Set(['active', 'past_due', 'trialing']);

export class BillingCancellationError extends Error {
  constructor(code, options = {}) {
    super(code);
    this.name = 'BillingCancellationError';
    this.code = code;
    this.retryable = options.retryable === true;
    this.providerStatus = options.providerStatus ?? null;
  }
}

/**
 * Decide se a exclusão pode prosseguir sem coordenação externa.
 * Um trial puramente local não representa recorrência; qualquer estado ativo
 * com identificador externo exige confirmação de cancelamento.
 */
export function cancellationRequirement(subscription) {
  if (!subscription || TERMINAL_STATUSES.has(subscription.status)) {
    return { required: false, blocked: false };
  }

  if (!BILLABLE_STATUSES.has(subscription.status)) {
    return { required: false, blocked: true, reason: 'UNKNOWN_BILLING_STATE' };
  }

  const externalSubscriptionId =
    typeof subscription.cakto_subscription_id === 'string'
      ? subscription.cakto_subscription_id.trim()
      : '';
  const externalOrderId =
    typeof subscription.cakto_order_id === 'string'
      ? subscription.cakto_order_id.trim()
      : '';

  if (externalSubscriptionId) {
    return {
      required: true,
      blocked: false,
      externalSubscriptionId,
      externalOrderId: externalOrderId || null,
    };
  }

  if (subscription.status === 'trialing' && !externalOrderId) {
    return { required: false, blocked: false };
  }

  return {
    required: false,
    blocked: true,
    reason: 'MISSING_EXTERNAL_SUBSCRIPTION_ID',
  };
}

function validatedCancellationEndpoint(rawEndpoint) {
  if (!rawEndpoint) {
    throw new BillingCancellationError('CANCELLATION_NOT_CONFIGURED');
  }

  let endpoint;
  try {
    endpoint = new URL(rawEndpoint);
  } catch {
    throw new BillingCancellationError('CANCELLATION_NOT_CONFIGURED');
  }

  const isLocalDevelopment =
    process.env.NODE_ENV !== 'production'
    && ['localhost', '127.0.0.1'].includes(endpoint.hostname);
  if (endpoint.protocol !== 'https:' && !isLocalDevelopment) {
    throw new BillingCancellationError('INSECURE_CANCELLATION_ENDPOINT');
  }

  return endpoint.toString();
}

/**
 * Contrato de saída para o adaptador Cakto/n8n.
 *
 * A exclusão só é autorizada quando a resposta confirma explicitamente um
 * estado terminal. O idempotency_key deve ser honrado pelo adaptador externo.
 */
export async function cancelExternalSubscription({
  subscription,
  userId,
  fetchImpl = globalThis.fetch,
  endpoint = process.env.CAKTO_CANCELLATION_URL,
  secret = process.env.CAKTO_CANCELLATION_SECRET,
  timeoutMs = 8_000,
}) {
  const requirement = cancellationRequirement(subscription);
  if (requirement.blocked) {
    throw new BillingCancellationError(requirement.reason);
  }
  if (!requirement.required) {
    return { confirmed: true, skipped: true, status: subscription?.status ?? null };
  }
  if (typeof fetchImpl !== 'function') {
    throw new BillingCancellationError('CANCELLATION_UNAVAILABLE', {
      retryable: true,
    });
  }
  if (!secret) {
    throw new BillingCancellationError('CANCELLATION_NOT_CONFIGURED');
  }

  const target = validatedCancellationEndpoint(endpoint);
  const idempotencyKey =
    `account-deletion:${subscription.id}:${requirement.externalSubscriptionId}`;

  let response;
  try {
    response = await fetchImpl(target, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        operation: 'cancel_subscription',
        provider: 'cakto',
        external_subscription_id: requirement.externalSubscriptionId,
        external_order_id: requirement.externalOrderId,
        account_user_id: userId,
        reason: 'account_deletion',
        idempotency_key: idempotencyKey,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new BillingCancellationError('CANCELLATION_UNAVAILABLE', {
      retryable: true,
    });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Uma resposta sem JSON nunca é uma confirmação válida.
  }

  if (!response.ok) {
    throw new BillingCancellationError('CANCELLATION_REJECTED', {
      retryable: response.status >= 500 || response.status === 429,
      providerStatus: response.status,
    });
  }

  const confirmedStatus =
    typeof payload?.status === 'string' ? payload.status.toLowerCase() : '';
  if (!TERMINAL_STATUSES.has(confirmedStatus)) {
    throw new BillingCancellationError('CANCELLATION_NOT_CONFIRMED', {
      retryable: true,
      providerStatus: response.status,
    });
  }

  return {
    confirmed: true,
    skipped: false,
    status: confirmedStatus,
    confirmationId:
      typeof payload.confirmation_id === 'string'
        ? payload.confirmation_id
        : null,
  };
}
