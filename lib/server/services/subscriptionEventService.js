const EVENT_STATUS = Object.freeze({
  purchase_approved: 'active',
  subscription_created: 'active',
  subscription_renewed: 'active',
  subscription_canceled: 'canceled',
  subscription_renewal_refused: 'past_due',
  refund: 'refunded',
  chargeback: 'chargeback',
});
const EVENT_RANK = Object.freeze({
  purchase_approved: 30,
  subscription_created: 30,
  subscription_renewed: 40,
  subscription_renewal_refused: 50,
  subscription_canceled: 60,
  refund: 70,
  chargeback: 80,
});

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requiredString(value, maxLength) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) return null;
  return normalized;
}

function optionalString(value, maxLength) {
  if (value === null || value === undefined || value === '') return null;
  return requiredString(value, maxLength);
}

function isoTimestamp(value) {
  const normalized = optionalString(value, 64);
  if (!normalized) return null;
  const timestamp = Date.parse(normalized);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toISOString();
}

export function subscriptionStatusForEvent(eventType) {
  return EVENT_STATUS[eventType] ?? null;
}

export function subscriptionEventRank(eventType) {
  return EVENT_RANK[eventType] ?? null;
}

/**
 * Espelho da ordenação aplicada pela RPC. Útil para testes de contrato e para
 * qualquer consumidor futuro que precise explicar por que um evento foi
 * ignorado.
 */
export function shouldApplyProviderEvent({
  incomingType,
  incomingCreatedAt,
  lastCreatedAt,
  lastRank = 0,
}) {
  const incomingRank = subscriptionEventRank(incomingType);
  const incomingTimestamp = Date.parse(incomingCreatedAt);
  if (!incomingRank || !Number.isFinite(incomingTimestamp)) return false;
  if (!lastCreatedAt) return true;

  const lastTimestamp = Date.parse(lastCreatedAt);
  if (!Number.isFinite(lastTimestamp)) return true;
  if (incomingTimestamp > lastTimestamp) return true;
  if (incomingTimestamp < lastTimestamp) return false;
  return incomingRank > lastRank;
}

/**
 * Valida e normaliza o contrato recebido do n8n/Cakto antes de chamar a RPC
 * transacional. Nenhum dado de erro contém payload do cliente.
 */
export function parseSubscriptionEvent(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { success: false, error: 'Invalid JSON body' };
  }

  let serializedPayload;
  try {
    serializedPayload = JSON.stringify(body);
  } catch {
    return { success: false, error: 'Invalid JSON body' };
  }
  if (serializedPayload.length > 65_536) {
    return { success: false, error: 'Payload too large' };
  }

  const externalEventId = requiredString(body.external_event_id, 200);
  const eventType = requiredString(body.event_type, 80);
  if (!externalEventId || !eventType) {
    return {
      success: false,
      error: 'external_event_id and event_type are required',
    };
  }
  if (!subscriptionStatusForEvent(eventType)) {
    return { success: false, error: 'Unknown event_type' };
  }

  const userId = optionalString(body.user_id, 36);
  if (userId && !UUID_PATTERN.test(userId)) {
    return { success: false, error: 'Invalid user_id' };
  }

  const customerEmail = optionalString(body.customer_email, 320);
  if (customerEmail && !EMAIL_PATTERN.test(customerEmail)) {
    return { success: false, error: 'Invalid customer_email' };
  }
  if (!userId && !customerEmail) {
    return {
      success: false,
      error: 'user_id or customer_email is required',
    };
  }

  const eventCreatedAt = isoTimestamp(body.event_created_at);
  if (!eventCreatedAt) {
    return { success: false, error: 'Invalid event_created_at' };
  }

  const currentPeriodStart = body.current_period_start
    ? isoTimestamp(body.current_period_start)
    : null;
  const currentPeriodEnd = body.current_period_end
    ? isoTimestamp(body.current_period_end)
    : null;

  if (body.current_period_start && !currentPeriodStart) {
    return { success: false, error: 'Invalid current_period_start' };
  }
  if (body.current_period_end && !currentPeriodEnd) {
    return { success: false, error: 'Invalid current_period_end' };
  }

  if (
    subscriptionStatusForEvent(eventType) === 'active'
    && (
      !currentPeriodEnd
      || Date.parse(currentPeriodEnd) <= Date.parse(eventCreatedAt)
    )
  ) {
    return {
      success: false,
      error: 'Active event requires a future current_period_end',
    };
  }

  const orderId = optionalString(body.cakto_order_id, 300);
  const subscriptionId = optionalString(body.cakto_subscription_id, 300);
  if (body.cakto_order_id && !orderId) {
    return { success: false, error: 'Invalid cakto_order_id' };
  }
  if (body.cakto_subscription_id && !subscriptionId) {
    return { success: false, error: 'Invalid cakto_subscription_id' };
  }

  return {
    success: true,
    value: {
      externalEventId,
      eventType,
      userId,
      customerEmail: customerEmail?.toLowerCase() ?? null,
      orderId,
      subscriptionId,
      currentPeriodStart,
      currentPeriodEnd,
      eventCreatedAt,
      payload: body,
    },
  };
}
