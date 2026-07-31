import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  digestRateLimitIdentity,
  enforceRateLimit,
  parseRateLimitDecision,
  validateRateLimitOptions,
} from '../lib/server/rateLimit.js';
import {
  canReadContent,
  isPremiumContent,
  isPublishedContent,
} from '../lib/server/services/contentVisibility.ts';

function workspaceFile(relativePath: string) {
  return fileURLToPath(new URL(`../${relativePath}`, import.meta.url));
}

class FakeResponse {
  statusCode = 200;
  body: unknown;
  headers = new Map<string, string>();

  setHeader(name: string, value: string) {
    this.headers.set(name.toLowerCase(), String(value));
    return this;
  }

  status(statusCode: number) {
    this.statusCode = statusCode;
    return this;
  }

  json(body: unknown) {
    this.body = body;
    return this;
  }
}

const OPTIONS = {
  route: 'content-access',
  identity: 'd9428888-122b-4b6f-8f0f-3fcaef803195',
  limit: 60,
  windowSeconds: 60,
  failureMode: 'closed',
};
const HASH_SECRET = 'test-rate-limit-secret-with-32-chars';

const NOW = new Date('2026-07-30T12:00:00.000Z');
const PUBLISHED_CONTENT = {
  active: true,
  archived_at: null,
  published_at: '2026-07-30T11:00:00.000Z',
  editorial_status: 'published',
  is_premium: false,
};

test('visibilidade falha fechada para rascunho, futuro e Premium nulo', () => {
  assert.equal(isPublishedContent(PUBLISHED_CONTENT, NOW), true);
  assert.equal(
    isPublishedContent(
      { ...PUBLISHED_CONTENT, editorial_status: 'draft' },
      NOW,
    ),
    false,
  );
  assert.equal(
    isPublishedContent(
      { ...PUBLISHED_CONTENT, published_at: '2026-07-30T13:00:00.000Z' },
      NOW,
    ),
    false,
  );
  assert.equal(isPremiumContent({ is_premium: null }), true);
  assert.equal(
    canReadContent({ ...PUBLISHED_CONTENT, is_premium: null }, false, NOW),
    false,
  );
  assert.equal(
    canReadContent({ ...PUBLISHED_CONTENT, is_premium: true }, true, NOW),
    true,
  );
});

test('identidade do limitador é validada e nunca persiste o identificador cru', () => {
  const validated = validateRateLimitOptions(OPTIONS);
  assert.deepEqual(validated, OPTIONS);

  const digest = digestRateLimitIdentity(
    OPTIONS.route,
    OPTIONS.identity,
    HASH_SECRET,
  );
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(digest, new RegExp(OPTIONS.identity));
  assert.equal(
    digest,
    digestRateLimitIdentity(OPTIONS.route, OPTIONS.identity, HASH_SECRET),
  );
  assert.notEqual(
    digest,
    digestRateLimitIdentity('account-export', OPTIONS.identity, HASH_SECRET),
  );
  assert.throws(
    () => digestRateLimitIdentity(OPTIONS.route, OPTIONS.identity, 'short'),
    /Invalid rate limit hash secret/,
  );

  assert.throws(
    () => validateRateLimitOptions({ ...OPTIONS, route: 'Content Access' }),
    /Invalid rate limit configuration/,
  );
  assert.throws(
    () => validateRateLimitOptions({ ...OPTIONS, identity: ' user-id' }),
    /Invalid rate limit configuration/,
  );
});

test('contrato da RPC é estrito e produz headers de orçamento completos', async () => {
  const response = new FakeResponse();
  let rpcArguments: Record<string, unknown> | undefined;

  const allowed = await enforceRateLimit(
    {},
    response,
    OPTIONS,
    {
      hashSecret: HASH_SECRET,
      consume: async (arguments_: Record<string, unknown>) => {
        rpcArguments = arguments_;
        return {
          data: {
            allowed: true,
            limit: 60,
            remaining: 42,
            reset_after_seconds: 31,
            window_seconds: 60,
          },
          error: null,
        };
      },
    },
  );

  assert.equal(allowed, true);
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers.get('ratelimit-limit'), '60');
  assert.equal(response.headers.get('ratelimit-remaining'), '42');
  assert.equal(response.headers.get('ratelimit-reset'), '31');
  assert.equal(response.headers.get('ratelimit-policy'), '60;w=60');
  assert.match(String(rpcArguments?.p_limiter_key), /^[a-f0-9]{64}$/);
  assert.equal(rpcArguments?.p_route, 'content-access');

  assert.equal(
    parseRateLimitDecision(
      {
        allowed: true,
        limit: 999,
        remaining: 1,
        reset_after_seconds: 1,
        window_seconds: 60,
      },
      60,
      60,
    ),
    null,
  );
});

test('429 usa o reset real e falhas fecham rotas sensíveis', async () => {
  const deniedResponse = new FakeResponse();
  const denied = await enforceRateLimit(
    {},
    deniedResponse,
    OPTIONS,
    {
      hashSecret: HASH_SECRET,
      consume: async () => ({
        data: {
          allowed: false,
          limit: 60,
          remaining: 0,
          reset_after_seconds: 7,
          window_seconds: 60,
        },
        error: null,
      }),
    },
  );

  assert.equal(denied, false);
  assert.equal(deniedResponse.statusCode, 429);
  assert.equal(deniedResponse.headers.get('retry-after'), '7');

  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const closedResponse = new FakeResponse();
    const closed = await enforceRateLimit(
      {},
      closedResponse,
      OPTIONS,
      {
        hashSecret: HASH_SECRET,
        consume: async () => { throw new Error('offline'); },
      },
    );
    assert.equal(closed, false);
    assert.equal(closedResponse.statusCode, 503);
    assert.equal(closedResponse.headers.get('retry-after'), '5');

    const openResponse = new FakeResponse();
    const open = await enforceRateLimit(
      {},
      openResponse,
      { ...OPTIONS, failureMode: 'open' },
      {
        hashSecret: HASH_SECRET,
        consume: async () => { throw new Error('offline'); },
      },
    );
    assert.equal(open, true);
    assert.equal(openResponse.statusCode, 200);
    assert.equal(openResponse.body, undefined);
  } finally {
    console.error = originalConsoleError;
  }
});

test('migration serializa consumo, satura abuso e restringe a RPC', async () => {
  const sql = await readFile(
    workspaceFile('supabase/migrations/20260730130000_rate_limits.sql'),
    'utf8',
  );

  assert.match(sql, /PRIMARY KEY \(limiter_key, route\)/i);
  assert.match(sql, /ON CONFLICT \(limiter_key, route\)[\s\S]+DO UPDATE SET/i);
  assert.match(
    sql,
    /LEAST\(public\.api_rate_limits\.request_count \+ 1, p_limit \+ 1\)/i,
  );
  assert.match(sql, /pg_advisory_xact_lock/i);
  assert.match(sql, /v_now := clock_timestamp\(\)/i);
  assert.match(sql, /RETURNS jsonb/i);
  assert.match(sql, /'reset_after_seconds'/i);
  assert.match(sql, /SET search_path = public, pg_temp/i);
  assert.match(
    sql,
    /REVOKE ALL ON public\.api_rate_limits[\s\S]+service_role/i,
  );
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.consume_api_rate_limit[\s\S]+TO service_role/i,
  );
});

test('progresso é atômico, monotônico e não pode ser escrito direto', async () => {
  const [migration, endpoint, catalog] = await Promise.all([
    readFile(
      workspaceFile(
        'supabase/migrations/20260730131000_content_progress_hardening.sql',
      ),
      'utf8',
    ),
    readFile(workspaceFile('api/user/content-progress.ts'), 'utf8'),
    readFile(workspaceFile('api/content/catalog.ts'), 'utf8'),
  ]);

  assert.match(migration, /CREATE OR REPLACE FUNCTION public\.save_content_progress/i);
  assert.match(migration, /ON CONFLICT \(user_id, content_id\)[\s\S]+DO UPDATE SET/i);
  assert.match(
    migration,
    /progress_percentage = GREATEST\([\s\S]+content_progress\.progress_percentage/i,
  );
  assert.match(migration, /completed = \([\s\S]+OR EXCLUDED\.completed/i);
  assert.match(
    migration,
    /v_percentage := ROUND\(p_progress_percentage, 2\);[\s\S]+v_completed := p_completed OR v_percentage >= 100/i,
  );
  assert.match(migration, /COALESCE\(v_content\.is_premium, true\)/i);
  assert.match(migration, /public\.has_premium_access\(p_user_id\)/i);
  assert.match(
    migration,
    /REVOKE INSERT, UPDATE, DELETE[\s\S]+FROM anon, authenticated/i,
  );
  assert.match(migration, /SET search_path = public, pg_temp/i);

  assert.match(endpoint, /\.rpc\('save_content_progress'/);
  assert.doesNotMatch(endpoint, /\.upsert\(/);
  assert.match(endpoint, /content:content_items!inner/);
  assert.match(endpoint, /contentId !== undefined/);
  assert.match(endpoint, /typeof contentId === 'string'/);
  assert.match(endpoint, /content\.editorial_status/);
  assert.match(endpoint, /failureMode: 'closed'/);
  assert.match(catalog, /editorial_status/);
  assert.match(catalog, /isPremiumContent\(item\)/);
  assert.match(catalog, /text_content: locked \? '' : item\.text_content/);
});

test('CSP do Vercel é JSON válido e permite somente frames necessários', async () => {
  const source = await readFile(workspaceFile('vercel.json'), 'utf8');
  const config = JSON.parse(source) as {
    headers: Array<{
      source: string;
      headers: Array<{ key: string; value: string }>;
    }>;
  };

  assert.ok(Array.isArray(config.headers));
  const globalHeaders = config.headers.find((entry) => entry.source === '/(.*)');
  assert.ok(globalHeaders);
  const csp = globalHeaders.headers.find(
    (header) => header.key === 'Content-Security-Policy',
  )?.value;
  assert.ok(csp);

  assert.match(csp, /script-src 'self';/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  assert.match(
    csp,
    /frame-src 'self' https:\/\/\*\.supabase\.co https:\/\/player\.vimeo\.com;/,
  );
  assert.match(csp, /worker-src 'self' blob:;/);
  assert.match(csp, /frame-ancestors 'none';/);

  const permissions = globalHeaders.headers.find(
    (header) => header.key === 'Permissions-Policy',
  )?.value;
  assert.match(permissions || '', /fullscreen=\(self "https:\/\/player\.vimeo\.com"\)/);
  assert.match(
    permissions || '',
    /picture-in-picture=\(self "https:\/\/player\.vimeo\.com"\)/,
  );
});
