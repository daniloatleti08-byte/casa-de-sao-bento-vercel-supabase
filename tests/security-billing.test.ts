import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  decidePremiumAccess,
  type SubscriptionEntitlement,
} from '../lib/server/services/entitlement.ts';
import {
  AccessService,
  ContentAccessError,
  type ContentAccessRepository,
} from '../lib/server/services/accessService.ts';
import {
  parseSubscriptionEvent,
  shouldApplyProviderEvent,
  subscriptionStatusForEvent,
} from '../lib/server/services/subscriptionEventService.js';
import {
  BillingCancellationError,
  cancellationRequirement,
  cancelExternalSubscription,
} from '../lib/server/services/billingCancellation.js';

const NOW = new Date('2026-07-30T12:00:00.000Z');
const FUTURE = '2026-08-30T12:00:00.000Z';
const PAST = '2026-07-29T12:00:00.000Z';

function subscription(
  overrides: Partial<SubscriptionEntitlement> = {},
): SubscriptionEntitlement {
  return {
    status: 'active',
    trial_ends_at: null,
    current_period_end: FUTURE,
    ...overrides,
  };
}

test('matriz Premium nega ausente, expirado e estados terminais', () => {
  assert.equal(decidePremiumAccess(null, NOW).allowed, false);
  assert.equal(
    decidePremiumAccess(
      subscription({ status: 'trialing', trial_ends_at: PAST }),
      NOW,
    ).allowed,
    false,
  );
  assert.equal(
    decidePremiumAccess(
      subscription({ status: 'active', current_period_end: null }),
      NOW,
    ).allowed,
    false,
  );

  for (const status of [
    'expired',
    'canceled',
    'past_due',
    'refunded',
    'chargeback',
  ]) {
    assert.equal(
      decidePremiumAccess(subscription({ status }), NOW).allowed,
      false,
      status,
    );
  }
});

test('matriz Premium permite apenas trial e assinatura dentro do prazo', () => {
  assert.deepEqual(
    decidePremiumAccess(
      subscription({ status: 'trialing', trial_ends_at: FUTURE }),
      NOW,
    ),
    { allowed: true, source: 'trial' },
  );
  assert.deepEqual(decidePremiumAccess(subscription(), NOW), {
    allowed: true,
    source: 'subscription',
  });
});

class FakeAccessRepository implements ContentAccessRepository {
  content = {
    active: true,
    archived_at: null,
    published_at: PAST,
    editorial_status: 'published',
    is_premium: false,
    content_type: 'audio',
    media_provider: 'supabase',
    external_video_id: null,
    storage_path: 'premium-content/audios/prayer.mp3',
  };

  userSubscription: SubscriptionEntitlement | null = null;
  signedPaths: string[] = [];

  async findPublishedContentById() {
    return this.content;
  }

  async findSubscription() {
    return this.userSubscription;
  }

  async createSignedDownloadUrl(storagePath: string) {
    this.signedPaths.push(storagePath);
    return 'https://signed.example.test/file';
  }
}

test('AccessService usa a mesma regra para conteúdo gratuito e Premium', async () => {
  const repository = new FakeAccessRepository();
  const service = new AccessService(repository);

  const freeAccess = await service.getContentAccess('content', 'user', NOW);
  assert.equal(freeAccess.type, 'storage');
  assert.equal(repository.signedPaths.length, 1);

  repository.content.is_premium = true;
  repository.userSubscription = subscription({ status: 'refunded' });
  await assert.rejects(
    service.getContentAccess('content', 'user', NOW),
    (error: unknown) =>
      error instanceof ContentAccessError
      && error.code === 'SUBSCRIPTION_EXPIRED',
  );
  assert.equal(repository.signedPaths.length, 1);

  repository.userSubscription = subscription();
  await service.getContentAccess('content', 'user', NOW);
  assert.equal(repository.signedPaths.length, 2);
});

test('AccessService não assina conteúdo futuro nem path inválido', async () => {
  const repository = new FakeAccessRepository();
  const service = new AccessService(repository);

  repository.content.published_at = FUTURE;
  await assert.rejects(
    service.getContentAccess('content', 'user', NOW),
    (error: unknown) =>
      error instanceof ContentAccessError
      && error.code === 'CONTENT_NOT_FOUND',
  );

  repository.content.published_at = PAST;
  repository.content.storage_path = '../secret';
  await assert.rejects(
    service.getContentAccess('content', 'user', NOW),
    (error: unknown) =>
      error instanceof ContentAccessError
      && error.code === 'CONTENT_NOT_CONFIGURED',
  );
});

const validEvent = {
  external_event_id: 'evt-100',
  event_type: 'subscription_renewed',
  user_id: 'd9428888-122b-4b6f-8f0f-3fcaef803195',
  customer_email: 'PESSOA@example.com',
  cakto_subscription_id: 'sub-100',
  current_period_start: '2026-07-30T12:00:00Z',
  current_period_end: '2026-08-30T12:00:00Z',
  event_created_at: '2026-07-30T12:00:00Z',
};

test('contrato de webhook valida período ativo e normaliza identidade', () => {
  const result = parseSubscriptionEvent(validEvent);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.value.customerEmail, 'pessoa@example.com');
    assert.equal(result.value.eventCreatedAt, '2026-07-30T12:00:00.000Z');
  }

  const invalid = parseSubscriptionEvent({
    ...validEvent,
    current_period_end: null,
  });
  assert.deepEqual(invalid, {
    success: false,
    error: 'Active event requires a future current_period_end',
  });
});

test('ordenação não deixa evento antigo ou menos restritivo regredir estado', () => {
  assert.equal(subscriptionStatusForEvent('refund'), 'refunded');
  assert.equal(subscriptionStatusForEvent('chargeback'), 'chargeback');

  assert.equal(
    shouldApplyProviderEvent({
      incomingType: 'subscription_renewed',
      incomingCreatedAt: '2026-07-29T12:00:00Z',
      lastCreatedAt: '2026-07-30T12:00:00Z',
      lastRank: 60,
    }),
    false,
  );
  assert.equal(
    shouldApplyProviderEvent({
      incomingType: 'subscription_renewed',
      incomingCreatedAt: '2026-07-30T12:00:00Z',
      lastCreatedAt: '2026-07-30T12:00:00Z',
      lastRank: 60,
    }),
    false,
  );
  assert.equal(
    shouldApplyProviderEvent({
      incomingType: 'chargeback',
      incomingCreatedAt: '2026-07-30T12:00:00Z',
      lastCreatedAt: '2026-07-30T12:00:00Z',
      lastRank: 40,
    }),
    true,
  );
});

test('exclusão exige identificador externo para estado faturável', () => {
  assert.deepEqual(
    cancellationRequirement({
      status: 'active',
      cakto_subscription_id: null,
      cakto_order_id: 'order',
    }),
    {
      required: false,
      blocked: true,
      reason: 'MISSING_EXTERNAL_SUBSCRIPTION_ID',
    },
  );
  assert.equal(
    cancellationRequirement({
      status: 'trialing',
      cakto_subscription_id: null,
      cakto_order_id: null,
    }).blocked,
    false,
  );
  assert.equal(
    cancellationRequirement({
      status: 'refunded',
      cakto_subscription_id: 'sub',
      cakto_order_id: 'order',
    }).required,
    false,
  );
});

test('cancelamento externo requer confirmação terminal e usa idempotência', async () => {
  let request: { url?: string; options?: Record<string, any> } = {};
  const fetchImpl = async (url: string, options: Record<string, any>) => {
    request = { url, options };
    return {
      ok: true,
      status: 200,
      async json() {
        return { status: 'canceled', confirmation_id: 'confirm-1' };
      },
    };
  };

  const result = await cancelExternalSubscription({
    subscription: {
      id: 'local-sub',
      status: 'active',
      cakto_subscription_id: 'external-sub',
      cakto_order_id: 'external-order',
    },
    userId: 'user-id',
    fetchImpl,
    endpoint: 'https://billing.example.test/cancel',
    secret: 'test-secret',
  });

  assert.equal(result.confirmed, true);
  assert.equal(result.skipped, false);
  assert.equal(request.url, 'https://billing.example.test/cancel');
  assert.equal(
    request.options?.headers['Idempotency-Key'],
    'account-deletion:local-sub:external-sub',
  );

  await assert.rejects(
    cancelExternalSubscription({
      subscription: {
        id: 'local-sub',
        status: 'active',
        cakto_subscription_id: 'external-sub',
        cakto_order_id: null,
      },
      userId: 'user-id',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          return { success: true };
        },
      }),
      endpoint: 'https://billing.example.test/cancel',
      secret: 'test-secret',
    }),
    (error: unknown) =>
      error instanceof BillingCancellationError
      && error.code === 'CANCELLATION_NOT_CONFIRMED',
  );
});

test('migration remove policies permissivas e instala processador transacional', async () => {
  const migrationPath = fileURLToPath(
    new URL(
      '../supabase/migrations/20260730100000_security_billing_hardening.sql',
      import.meta.url,
    ),
  );
  const sql = await readFile(migrationPath, 'utf8');
  const storageSql = await readFile(
    fileURLToPath(
      new URL(
        '../supabase/migrations/20260729225000_storage_premium_content.sql',
        import.meta.url,
      ),
    ),
    'utf8',
  );

  assert.match(
    sql,
    /drop policy if exists "Public read active content items"/i,
  );
  assert.match(
    sql,
    /drop policy if exists "Authenticated read premium-content via signed URL"/i,
  );
  assert.match(sql, /s\.status = 'active'[\s\S]+current_period_end > now\(\)/i);
  assert.match(
    sql,
    /insert into public\.profiles[\s\S]+from auth\.users auth_user[\s\S]+on conflict \(id\) do nothing/i,
  );
  assert.match(
    sql,
    /create or replace function public\.handle_new_user\(\)[\s\S]+raw_user_meta_data->>'name'[\s\S]+raw_user_meta_data->>'full_name'/i,
  );
  assert.match(
    sql,
    /insert into public\.subscriptions[\s\S]+auth_user\.created_at[\s\S]+interval '48 hours'[\s\S]+then 'trialing'[\s\S]+else 'expired'[\s\S]+on conflict \(user_id\) do nothing/i,
  );
  assert.match(sql, /for update;/i);
  assert.match(sql, /attempt_count = attempt_count \+ 1/i);
  assert.match(sql, /processing_result = 'ignored_out_of_order'/i);
  assert.match(sql, /processing_result = 'ignored_invalid_transition'/i);
  assert.match(sql, /processing_result = 'ignored_different_subscription'/i);
  assert.match(sql, /if v_event\.processed then/i);
  assert.match(
    sql,
    /create unique index if not exists subscriptions_cakto_subscription_id_uidx[\s\S]+btrim\(cakto_subscription_id\)/i,
  );
  assert.match(
    sql,
    /if nullif\(btrim\(coalesce\(p_subscription_id, ''\)\), ''\) is not null[\s\S]+where btrim\(cakto_subscription_id\) = btrim\(p_subscription_id\)[\s\S]+if v_subscription\.id is null and p_user_id is not null/i,
  );
  assert.match(
    sql,
    /Ambiguous subscription email identity[\s\S]+SUBSCRIPTION_IDENTITY_AMBIGUOUS/i,
  );
  assert.match(
    sql,
    /update public\.payment_events[\s\S]+set user_id = v_subscription\.user_id/i,
  );
  assert.match(sql, /grant execute[\s\S]+to service_role/i);
  assert.match(
    storageSql,
    /DROP POLICY IF EXISTS "admin_upload_premium_content"/i,
  );
  assert.match(
    storageSql,
    /DROP POLICY IF EXISTS "admin_update_premium_content"/i,
  );
  assert.match(
    storageSql,
    /bucket_id = 'premium-content'[\s\S]+public\.is_admin\(auth\.uid\(\)\)/i,
  );
  assert.doesNotMatch(
    storageSql,
    /SELECT 1 FROM public\.admin_users/i,
  );
});
