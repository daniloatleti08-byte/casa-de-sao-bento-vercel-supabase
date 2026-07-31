import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  createExpiredTrialsHandler,
  trialNotificationLeaseSeconds,
} from '../api/integrations/n8n/expired-trials.js';
import {
  createTrialNotifiedHandler,
  parseTrialNotificationCallback,
} from '../api/integrations/n8n/trial-notified.js';

const SUBSCRIPTION_ID = 'd9428888-122b-4b6f-8f0f-3fcaef803195';
const USER_ID = '8ce7c829-f26b-4218-9707-922c015923b5';
const CLAIM_TOKEN = 'ee88d1ca-ac45-49f4-b347-5e614a523067';
const INTEGRATION_SECRET = 'integration-test-secret';

class FakeResponse {
  statusCode = 200;
  body: any;
  headers = new Map<string, string>();

  setHeader(name: string, value: string) {
    this.headers.set(name.toLowerCase(), String(value));
    return this;
  }

  status(statusCode: number) {
    this.statusCode = statusCode;
    return this;
  }

  end(serializedBody: string) {
    this.body = JSON.parse(serializedBody);
    return this;
  }
}

function integrationRequest(method: string, body?: Record<string, unknown>) {
  return {
    method,
    headers: {
      authorization: `Bearer ${INTEGRATION_SECRET}`,
    },
    body,
  };
}

test('claim usa lease limitado e devolve contrato explícito de ack/retry', async () => {
  const previousSecret = process.env.N8N_INTEGRATION_SECRET;
  const previousCheckout = process.env.CAKTO_CHECKOUT_URL;
  const previousLease = process.env.N8N_TRIAL_NOTIFICATION_LEASE_SECONDS;
  process.env.N8N_INTEGRATION_SECRET = INTEGRATION_SECRET;
  process.env.CAKTO_CHECKOUT_URL = 'https://checkout.example.test/assinar';
  process.env.N8N_TRIAL_NOTIFICATION_LEASE_SECONDS = '900';

  let rpcName = '';
  let rpcArguments: Record<string, unknown> = {};
  const handler = createExpiredTrialsHandler({
    getAdmin: () => ({
      async rpc(name: string, arguments_: Record<string, unknown>) {
        rpcName = name;
        rpcArguments = arguments_;
        return {
          data: [{
            subscription_id: SUBSCRIPTION_ID,
            user_id: USER_ID,
            customer_email: 'pessoa@example.test',
            trial_ends_at: '2026-07-30T10:00:00.000Z',
            claim_token: CLAIM_TOKEN,
            claimed_at: '2026-07-30T12:00:00.000Z',
            lease_until: '2026-07-30T12:15:00.000Z',
            attempt_count: 2,
            first_name: 'Bento',
            wa_country: '55',
            wa_ddd: '11',
            wa_number: '99999-9999',
          }],
          error: null,
        };
      },
    }),
  });

  try {
    const response = new FakeResponse();
    await handler(integrationRequest('GET'), response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(rpcName, 'claim_expired_trial_notifications');
    assert.deepEqual(rpcArguments, {
      p_limit: 200,
      p_lease_seconds: 900,
    });
    assert.equal(response.body.claims.length, 1);
    assert.equal(response.body.claims[0].claim_token, CLAIM_TOKEN);
    assert.equal(response.body.claims[0].telefone, '5511999999999');
    assert.equal(
      response.body.claims[0].idempotency_key,
      `trial-expiry:${SUBSCRIPTION_ID}`,
    );
    assert.equal(
      response.body.delivery_contract.callback_path,
      '/api/integrations/n8n/trial-notified',
    );
    assert.deepEqual(
      response.body.delivery_contract.required_fields,
      ['subscription_id', 'claim_token', 'status'],
    );
    assert.deepEqual(
      Object.keys(response.body.delivery_contract.outcomes),
      ['sent', 'retry'],
    );
    assert.equal(
      response.body.delivery_contract.outcomes.sent.action,
      'acknowledge_delivery',
    );
    assert.equal(
      response.body.delivery_contract.outcomes.retry.action,
      'release_claim',
    );
  } finally {
    if (previousSecret === undefined) {
      delete process.env.N8N_INTEGRATION_SECRET;
    } else {
      process.env.N8N_INTEGRATION_SECRET = previousSecret;
    }
    if (previousCheckout === undefined) {
      delete process.env.CAKTO_CHECKOUT_URL;
    } else {
      process.env.CAKTO_CHECKOUT_URL = previousCheckout;
    }
    if (previousLease === undefined) {
      delete process.env.N8N_TRIAL_NOTIFICATION_LEASE_SECONDS;
    } else {
      process.env.N8N_TRIAL_NOTIFICATION_LEASE_SECONDS = previousLease;
    }
  }

  assert.equal(trialNotificationLeaseSeconds('10'), 60);
  assert.equal(trialNotificationLeaseSeconds('9999'), 3600);
  assert.equal(trialNotificationLeaseSeconds('invalid'), 600);
});

test('callback valida token e separa confirmação de retry', () => {
  assert.deepEqual(
    parseTrialNotificationCallback({
      subscription_id: SUBSCRIPTION_ID,
      claim_token: CLAIM_TOKEN,
      status: 'sent',
      sent_at: '2026-07-30T12:00:00Z',
      message_id: 'wamid-123',
    }),
    {
      success: true,
      value: {
        subscriptionId: SUBSCRIPTION_ID,
        claimToken: CLAIM_TOKEN,
        outcome: 'sent',
        sentAt: '2026-07-30T12:00:00.000Z',
        messageId: 'wamid-123',
        deliveryErrorCode: null,
      },
    },
  );

  const retry = parseTrialNotificationCallback({
    subscription_id: SUBSCRIPTION_ID,
    claim_token: CLAIM_TOKEN,
    status: 'retry',
    error_code: 'provider_timeout',
  });
  assert.equal(retry.success, true);
  if (retry.success) {
    assert.equal(retry.value.outcome, 'retry');
    assert.equal(retry.value.deliveryErrorCode, 'provider_timeout');
    assert.equal(retry.value.messageId, null);
  }

  assert.deepEqual(
    parseTrialNotificationCallback({
      subscription_id: SUBSCRIPTION_ID,
      status: 'sent',
    }),
    { success: false, error: 'claim_token must be a UUID' },
  );
  assert.deepEqual(
    parseTrialNotificationCallback({
      subscription_id: SUBSCRIPTION_ID,
      claim_token: CLAIM_TOKEN,
      status: 'failed',
    }),
    { success: false, error: 'status must be either sent or retry' },
  );
  assert.deepEqual(
    parseTrialNotificationCallback({
      subscription_id: SUBSCRIPTION_ID,
      claim_token: CLAIM_TOKEN,
      status: 'retry',
      error_code: 'timeout for +55 11 99999-9999',
    }),
    {
      success: false,
      error: 'error_code must contain only safe code characters',
    },
  );
});

test('callback trata assinatura ativa como no-op idempotente', async () => {
  const previousSecret = process.env.N8N_INTEGRATION_SECRET;
  process.env.N8N_INTEGRATION_SECRET = INTEGRATION_SECRET;

  let rpcArguments: Record<string, unknown> = {};
  const handler = createTrialNotifiedHandler({
    getAdmin: () => ({
      async rpc(_name: string, arguments_: Record<string, unknown>) {
        rpcArguments = arguments_;
        return {
          data: {
            result: 'no_longer_trialing',
            subscription_id: SUBSCRIPTION_ID,
            applied: false,
            current_status: 'active',
          },
          error: null,
        };
      },
    }),
  });

  try {
    const response = new FakeResponse();
    await handler(
      integrationRequest('POST', {
        subscription_id: SUBSCRIPTION_ID,
        claim_token: CLAIM_TOKEN,
        status: 'sent',
        message_id: 'wamid-123',
      }),
      response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.body.success, true);
    assert.equal(response.body.applied, false);
    assert.equal(response.body.result, 'no_longer_trialing');
    assert.equal(response.body.current_status, 'active');
    assert.equal(rpcArguments.p_outcome, 'sent');
    assert.equal(rpcArguments.p_claim_token, CLAIM_TOKEN);
  } finally {
    if (previousSecret === undefined) {
      delete process.env.N8N_INTEGRATION_SECRET;
    } else {
      process.env.N8N_INTEGRATION_SECRET = previousSecret;
    }
  }
});

test('retry libera o lease e repetição é reconhecida sem nova mutação', async () => {
  const previousSecret = process.env.N8N_INTEGRATION_SECRET;
  process.env.N8N_INTEGRATION_SECRET = INTEGRATION_SECRET;

  let callCount = 0;
  const handler = createTrialNotifiedHandler({
    getAdmin: () => ({
      async rpc(_name: string, arguments_: Record<string, unknown>) {
        callCount += 1;
        assert.equal(arguments_.p_outcome, 'retry');
        assert.equal(arguments_.p_error_code, 'provider_timeout');
        return {
          data: {
            result: callCount === 1 ? 'retry_released' : 'already_released',
            subscription_id: SUBSCRIPTION_ID,
            applied: callCount === 1,
            current_status: 'trialing',
          },
          error: null,
        };
      },
    }),
  });

  try {
    const body = {
      subscription_id: SUBSCRIPTION_ID,
      claim_token: CLAIM_TOKEN,
      status: 'retry',
      error_code: 'provider_timeout',
    };
    const firstResponse = new FakeResponse();
    const repeatedResponse = new FakeResponse();

    await handler(integrationRequest('POST', body), firstResponse);
    await handler(integrationRequest('POST', body), repeatedResponse);

    assert.equal(firstResponse.statusCode, 200);
    assert.equal(firstResponse.body.result, 'retry_released');
    assert.equal(firstResponse.body.applied, true);
    assert.equal(repeatedResponse.statusCode, 200);
    assert.equal(repeatedResponse.body.result, 'already_released');
    assert.equal(repeatedResponse.body.applied, false);
  } finally {
    if (previousSecret === undefined) {
      delete process.env.N8N_INTEGRATION_SECRET;
    } else {
      process.env.N8N_INTEGRATION_SECRET = previousSecret;
    }
  }
});

test('migration serializa claims, recupera lease e protege o estado da assinatura', async () => {
  const migration = await readFile(
    fileURLToPath(
      new URL(
        '../supabase/migrations/20260730133000_n8n_trial_notification_claims.sql',
        import.meta.url,
      ),
    ),
    'utf8',
  );

  assert.match(
    migration,
    /CREATE TABLE IF NOT EXISTS public\.trial_notification_deliveries/i,
  );
  assert.match(
    migration,
    /ALTER TABLE public\.trial_notification_deliveries ENABLE ROW LEVEL SECURITY/i,
  );
  assert.match(
    migration,
    /last_error_code text CHECK[\s\S]+LENGTH\(last_error_code\) BETWEEN 1 AND 80[\s\S]+A-Za-z0-9_.:-/i,
  );
  assert.match(
    migration,
    /REVOKE ALL ON TABLE public\.trial_notification_deliveries[\s\S]+PUBLIC, anon, authenticated, service_role/i,
  );
  assert.match(
    migration,
    /CREATE OR REPLACE FUNCTION public\.claim_expired_trial_notifications/i,
  );
  assert.match(migration, /FOR UPDATE OF s SKIP LOCKED/i);
  assert.match(
    migration,
    /existing_delivery\.claim_token IS NULL[\s\S]+existing_delivery\.lease_until <= v_now/i,
  );
  assert.match(
    migration,
    /ON CONFLICT ON CONSTRAINT trial_notification_deliveries_pkey DO UPDATE[\s\S]+attempt_count = delivery\.attempt_count \+ 1/i,
  );
  assert.match(
    migration,
    /CREATE OR REPLACE FUNCTION public\.complete_expired_trial_notification/i,
  );
  assert.match(
    migration,
    /IF v_subscription\.status <> 'trialing'[\s\S]+no_longer_trialing/i,
  );
  assert.match(
    migration,
    /v_delivery\.claim_token IS DISTINCT FROM p_claim_token[\s\S]+stale_claim/i,
  );
  assert.match(
    migration,
    /IF p_outcome = 'retry'[\s\S]+retry_released/i,
  );
  assert.match(
    migration,
    /SET status = 'expired'[\s\S]+subscription\.status = 'trialing'[\s\S]+trial_end_notified_at IS NULL/i,
  );
  assert.match(
    migration,
    /GRANT EXECUTE ON FUNCTION public\.claim_expired_trial_notifications[\s\S]+TO service_role/i,
  );
  assert.match(
    migration,
    /GRANT EXECUTE ON FUNCTION public\.complete_expired_trial_notification[\s\S]+TO service_role/i,
  );
  assert.doesNotMatch(
    migration,
    /GRANT EXECUTE ON FUNCTION public\.(?:claim|complete)_expired_trial_notification[^;]+TO (?:anon|authenticated)/i,
  );
});
