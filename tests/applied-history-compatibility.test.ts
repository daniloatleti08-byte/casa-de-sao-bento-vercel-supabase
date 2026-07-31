import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const migrationPath = fileURLToPath(
  new URL(
    '../supabase/migrations/20260730136000_applied_history_compatibility.sql',
    import.meta.url,
  ),
);

test('migration corretiva reaplica hardening de storage e signup', async () => {
  const sql = await readFile(migrationPath, 'utf8');

  assert.match(
    sql,
    /VALUES \([\s\S]+83886080[\s\S]+ON CONFLICT \(id\) DO UPDATE[\s\S]+public = false/i,
  );
  assert.match(sql, /DROP POLICY IF EXISTS "admin_update_premium_content"/i);
  assert.match(
    sql,
    /CREATE POLICY "Admin upload to premium-content"[\s\S]+public\.is_admin\(auth\.uid\(\)\)/i,
  );
  assert.match(
    sql,
    /CREATE POLICY "Admin read premium-content metadata"[\s\S]+public\.is_admin\(auth\.uid\(\)\)/i,
  );
  assert.doesNotMatch(
    sql,
    /CREATE POLICY "Authenticated read premium-content via signed URL"/i,
  );

  assert.match(
    sql,
    /CREATE OR REPLACE FUNCTION public\.handle_new_user\(\)[\s\S]+raw_user_meta_data->>'name'[\s\S]+raw_user_meta_data->>'full_name'/i,
  );
  assert.match(
    sql,
    /INSERT INTO public\.profiles[\s\S]+FROM auth\.users AS auth_user[\s\S]+ON CONFLICT \(id\) DO NOTHING/i,
  );
  assert.match(
    sql,
    /INSERT INTO public\.subscriptions[\s\S]+auth_user\.created_at[\s\S]+interval '48 hours'[\s\S]+THEN 'trialing'[\s\S]+ELSE 'expired'/i,
  );
});

test('migration corretiva reaplica identidade forte do billing', async () => {
  const sql = await readFile(migrationPath, 'utf8');

  assert.match(
    sql,
    /SET cakto_order_id = NULLIF\(btrim\(cakto_order_id\), ''\)[\s\S]+cakto_subscription_id = NULLIF\(btrim\(cakto_subscription_id\), ''\)/i,
  );
  assert.match(
    sql,
    /CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_cakto_subscription_id_uidx[\s\S]+btrim\(cakto_subscription_id\)/i,
  );
  assert.match(
    sql,
    /IF NULLIF\(btrim\(COALESCE\(p_subscription_id, ''\)\), ''\) IS NOT NULL[\s\S]+WHERE btrim\(subscription\.cakto_subscription_id\)[\s\S]+IF v_subscription\.id IS NULL AND p_user_id IS NOT NULL/i,
  );
  assert.match(
    sql,
    /Ambiguous subscription email identity[\s\S]+SUBSCRIPTION_IDENTITY_AMBIGUOUS/i,
  );
  assert.match(
    sql,
    /UPDATE public\.payment_events[\s\S]+SET user_id = v_subscription\.user_id/i,
  );
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.process_subscription_event[\s\S]+PUBLIC, anon, authenticated, service_role/i,
  );
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.process_subscription_event[\s\S]+TO service_role/i,
  );
});

test('migration corretiva endurece prayer_tags e preserva legado uma vez', async () => {
  const sql = await readFile(migrationPath, 'utf8');

  assert.match(
    sql,
    /UPDATE public\.profiles[\s\S]+SET prayer_tags = '\{\}'::text\[\][\s\S]+WHERE prayer_tags IS NULL/i,
  );
  assert.match(
    sql,
    /ALTER COLUMN prayer_tags SET DEFAULT '\{\}'::text\[\],[\s\S]+ALTER COLUMN prayer_tags SET NOT NULL/i,
  );
  assert.match(
    sql,
    /INSERT INTO public\.user_favorites[\s\S]+FROM public\.favorites AS favorite[\s\S]+ON CONFLICT \(user_id, target_type, target_id\) DO NOTHING/i,
  );
  assert.match(
    sql,
    /REVOKE INSERT, UPDATE, DELETE[\s\S]+public\.routine_completions, public\.favorites, public\.user_daily_routines[\s\S]+FROM authenticated/i,
  );
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.complete_daily_routine\(text\)[\s\S]+PUBLIC, anon, authenticated, service_role/i,
  );
});
