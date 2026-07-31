import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const migrationPath = fileURLToPath(
  new URL(
    '../supabase/migrations/20260730132000_data_api_least_privilege_grants.sql',
    import.meta.url,
  ),
);

test('Data API concede ao service_role apenas operações usadas pelo backend', async () => {
  const sql = await readFile(migrationPath, 'utf8');

  assert.match(sql, /GRANT USAGE ON SCHEMA public TO authenticated, service_role/i);
  assert.match(
    sql,
    /GRANT SELECT ON TABLE[\s\S]+public\.admin_users[\s\S]+public\.life_rules[\s\S]+public\.user_favorites[\s\S]+TO service_role/i,
  );
  assert.match(
    sql,
    /GRANT INSERT, UPDATE, DELETE ON TABLE[\s\S]+public\.content_items[\s\S]+TO service_role/i,
  );
  assert.match(
    sql,
    /GRANT INSERT, UPDATE, DELETE ON TABLE[\s\S]+public\.user_favorites[\s\S]+TO service_role/i,
  );
  assert.match(
    sql,
    /GRANT UPDATE ON TABLE[\s\S]+public\.subscriptions,[\s\S]+public\.user_track_progress[\s\S]+TO service_role/i,
  );
  assert.match(
    sql,
    /REVOKE ALL ON TABLE[\s\S]+public\.payment_events,[\s\S]+public\.api_rate_limits[\s\S]+service_role/i,
  );
  assert.match(
    sql,
    /REVOKE ALL ON TABLE[\s\S]+public\.profiles,[\s\S]+public\.api_rate_limits[\s\S]+FROM anon/i,
  );
  assert.match(
    sql,
    /REVOKE ALL ON TABLE[\s\S]+public\.profiles,[\s\S]+public\.api_rate_limits[\s\S]+FROM service_role/i,
  );
  assert.match(
    sql,
    /REVOKE INSERT, UPDATE, DELETE ON TABLE[\s\S]+public\.profiles,[\s\S]+public\.life_rule_items,[\s\S]+public\.api_rate_limits[\s\S]+FROM authenticated/i,
  );
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.process_subscription_event[\s\S]+FROM PUBLIC, anon, authenticated, service_role/i,
  );
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.process_subscription_event[\s\S]+TO service_role/i,
  );
  assert.doesNotMatch(sql, /GRANT ALL/i);

  const grantStatements = sql.match(/GRANT\s+[^;]+;/gi) || [];
  const serviceRoleTableGrants = grantStatements.filter(
    (statement) =>
      /\bON TABLE\b/i.test(statement)
      && /\bTO service_role\b/i.test(statement),
  );
  for (const statement of serviceRoleTableGrants) {
    assert.doesNotMatch(statement, /public\.(?:api_rate_limits|payment_events)/i);
  }
});

test('config local exercita grants explícitos e callbacks HTTP reais', async () => {
  const config = await readFile(
    fileURLToPath(new URL('../supabase/config.toml', import.meta.url)),
    'utf8',
  );

  assert.match(config, /^auto_expose_new_tables = false$/m);
  assert.match(
    config,
    /"http:\/\/127\.0\.0\.1:3000\/redefinir-senha"/,
  );
  assert.match(
    config,
    /"http:\/\/localhost:3000\/redefinir-senha"/,
  );
  assert.match(config, /^file_size_limit = "80MiB"$/m);
  assert.doesNotMatch(config, /"https:\/\/127\.0\.0\.1:3000"/);
});
