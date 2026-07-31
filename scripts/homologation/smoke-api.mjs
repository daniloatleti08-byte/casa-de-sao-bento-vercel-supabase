import assert from 'node:assert/strict';

const baseUrl = String(process.env.HOMOLOGATION_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const adminToken = String(process.env.HOMOLOGATION_ADMIN_TOKEN || '').trim();

if (!baseUrl) {
  console.error(
    'Defina HOMOLOGATION_BASE_URL para uma implantação isolada de homologação.',
  );
  process.exit(1);
}

const parsedBaseUrl = new URL(baseUrl);
const localHost = ['localhost', '127.0.0.1', '::1'].includes(
  parsedBaseUrl.hostname,
);
if (parsedBaseUrl.protocol !== 'https:' && !localHost) {
  console.error('HOMOLOGATION_BASE_URL precisa usar HTTPS fora do ambiente local.');
  process.exit(1);
}

async function request(path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
    ...init,
  });

  return {
    status: response.status,
    contentType: response.headers.get('content-type') || '',
  };
}

const anonymousChecks = await Promise.all([
  request('/api/admin/health'),
  request('/api/user/home'),
  request('/api/account/export'),
  request('/api/content/catalog'),
]);

for (const result of anonymousChecks) {
  assert.equal(result.status, 401);
  assert.match(result.contentType, /application\/json/i);
}

const methodCheck = await request('/api/user/tracks/start');
assert.equal(methodCheck.status, 405);

if (adminToken) {
  const health = await request('/api/admin/health', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(health.status, 200);
  assert.match(health.contentType, /application\/json/i);
}

console.log(
  JSON.stringify({
    status: 'ok',
    base_url: parsedBaseUrl.origin,
    anonymous_boundaries: anonymousChecks.length,
    authenticated_health: Boolean(adminToken),
  }),
);
