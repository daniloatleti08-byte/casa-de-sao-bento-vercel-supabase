import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  normalizeLifeRulePayload,
  rankTrack,
  recommendationFor,
  type TrackCandidate,
} from '../lib/server/services/prayerLifecycle.ts';

const TRACK: TrackCandidate = {
  id: 'track',
  title: 'Silêncio e constância',
  tags: ['Silêncio', 'Lectio'],
  is_premium: false,
  display_order: 4,
  version: 1,
};

function workspaceFile(relativePath: string) {
  return fileURLToPath(new URL(`../${relativePath}`, import.meta.url));
}

test('recomendação usa tags reais sem depender de caixa', () => {
  assert.equal(rankTrack(TRACK, ['silêncio']), 996);
  assert.match(recommendationFor(TRACK, ['SILÊNCIO']), /Silêncio/);
  assert.match(
    recommendationFor({ ...TRACK, tags: [] }, []),
    /primeiro passo sereno/,
  );
});

test('normalização da Regra de Vida limita tamanho, horário e inteiros', () => {
  const payload = normalizeLifeRulePayload({
    name: `  ${'R'.repeat(100)}  `,
    preferred_period: 'invalid',
    preferred_time: '29:99',
    estimated_minutes: 7.9,
    items: Array.from({ length: 15 }, (_, index) => ({
      label: index === 0 ? '' : `Prática ${index}`,
      practice_type: index === 0 ? 'unknown' : 'silence',
      period: 'morning',
      scheduled_time: index === 0 ? '24:00' : '06:30',
      estimated_minutes: index === 0 ? Number.POSITIVE_INFINITY : 3.8,
      enabled: index !== 1,
    })),
  });

  assert.equal(payload.name.length, 80);
  assert.equal(payload.preferred_period, 'anytime');
  assert.equal(payload.preferred_time, null);
  assert.equal(payload.estimated_minutes, 7);
  assert.equal(payload.items.length, 12);
  assert.deepEqual(payload.items[0], {
    label: 'Momento de oração',
    practice_type: 'prayer',
    period: 'morning',
    scheduled_time: null,
    estimated_minutes: 5,
    position: 0,
    enabled: true,
  });
  assert.equal(payload.items[1].scheduled_time, '06:30');
  assert.equal(payload.items[1].estimated_minutes, 3);
  assert.equal(payload.items[1].enabled, false);
});

test('migration do núcleo mantém autorização e mutações atômicas', async () => {
  const sql = await readFile(
    workspaceFile(
      'supabase/migrations/20260730110000_core_prayer_lifecycle.sql',
    ),
    'utf8',
  );

  assert.match(sql, /public\.has_premium_access\(v_user_id\)/i);
  assert.match(sql, /COALESCE\(v_track\.is_premium, true\)/i);
  assert.match(sql, /ALTER COLUMN is_premium SET NOT NULL/i);
  assert.match(
    sql,
    /SET prayer_tags = '\{\}'::text\[\][\s\S]+ALTER COLUMN prayer_tags SET NOT NULL/i,
  );
  assert.doesNotMatch(sql, /SET search_path = public\s*\n/i);
  assert.equal(
    (sql.match(/SECURITY DEFINER\s+SET search_path = public, pg_temp/gi) || [])
      .length,
    8,
  );
  assert.match(
    sql,
    /FROM public\.profiles[\s\S]+WHERE id = v_user_id[\s\S]+FOR UPDATE/i,
  );
  assert.match(
    sql,
    /CREATE OR REPLACE FUNCTION public\.save_current_track_progress/i,
  );
  assert.match(
    sql,
    /CREATE OR REPLACE FUNCTION public\.save_current_track_progress[\s\S]+JOIN public\.prayer_tracks[\s\S]+COALESCE\(v_progress\.is_premium, true\)[\s\S]+public\.has_premium_access\(v_user_id\)/i,
  );
  assert.match(
    sql,
    /last_step_index = p_step_index,[\s\S]+current_intention_id = CASE/i,
  );
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.resume_track\(p_track_id uuid DEFAULT NULL\)/i);
  assert.match(sql, /p_track_id IS NULL OR progress\.track_id = p_track_id/i);
  assert.match(
    sql,
    /CREATE OR REPLACE FUNCTION public\.resume_track[\s\S]+public\.has_premium_access\(v_user_id\)/i,
  );
  assert.match(sql, /jsonb_array_length\(v_items\) > 12/i);
  assert.match(
    sql,
    /REVOKE INSERT, UPDATE, DELETE[\s\S]+life_rules[\s\S]+FROM authenticated/i,
  );
  assert.match(
    sql,
    /INSERT INTO public\.user_favorites[\s\S]+FROM public\.favorites favorite[\s\S]+ON CONFLICT \(user_id, target_type, target_id\) DO NOTHING/i,
  );
  assert.match(
    sql,
    /REVOKE INSERT, UPDATE, DELETE[\s\S]+public\.routine_completions,[\s\S]+public\.favorites,[\s\S]+public\.user_daily_routines[\s\S]+FROM authenticated/i,
  );
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.complete_daily_routine\(text\)[\s\S]+FROM PUBLIC, anon, authenticated/i,
  );
  assert.doesNotMatch(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.save_current_track_step\(integer\)/i,
  );
  assert.doesNotMatch(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.set_current_track_intention\(uuid\)/i,
  );
  assert.match(sql, /completed_at AT TIME ZONE 'America\/Sao_Paulo'/i);
  assert.match(
    sql,
    /CREATE OR REPLACE FUNCTION public\.complete_current_track_day[\s\S]+JOIN public\.prayer_tracks[\s\S]+COALESCE\(v_progress\.track_is_premium, true\)[\s\S]+public\.has_premium_access\(v_user_id\)/i,
  );
  assert.match(
    sql,
    /FROM public\.user_track_progress[\s\S]+status = 'in_progress'[\s\S]+FOR UPDATE/i,
  );
});

test('endpoints service-role compartilham entitlement e contratos seguros', async () => {
  const [current, catalog, progress, start, resume] = await Promise.all([
    readFile(workspaceFile('api/user/tracks/current.ts'), 'utf8'),
    readFile(workspaceFile('api/user/tracks/catalog.ts'), 'utf8'),
    readFile(workspaceFile('api/user/tracks/progress.ts'), 'utf8'),
    readFile(workspaceFile('api/user/tracks/start.ts'), 'utf8'),
    readFile(workspaceFile('api/user/tracks/resume.ts'), 'utf8'),
  ]);

  assert.match(current, /decidePremiumAccess/);
  assert.match(catalog, /decidePremiumAccess/);
  assert.doesNotMatch(current, /if \(!subscription\.current_period_end\) return true/);
  assert.doesNotMatch(catalog, /!subscription\.current_period_end/);
  assert.match(current, /track\.is_premium === false/);
  assert.match(catalog, /track\.is_premium !== false/);
  assert.match(progress, /save_current_track_progress/);
  assert.match(progress, /PREMIUM_REQUIRED/);
  assert.doesNotMatch(progress, /save_current_track_step/);
  assert.doesNotMatch(progress, /set_current_track_intention/);
  assert.match(start, /uuidSchema\.safeParse/);
  assert.match(resume, /uuidSchema\.safeParse/);

  for (const source of [current, catalog, progress, start, resume]) {
    assert.match(source, /Cache-Control', 'private, no-store'/);
  }
});

test('Regra de Vida pode ser pausada e retomada sem escrita direta', async () => {
  const [migration, endpoint] = await Promise.all([
    readFile(
      workspaceFile(
        'supabase/migrations/20260730125000_life_rule_status.sql',
      ),
      'utf8',
    ),
    readFile(workspaceFile('api/user/life-rule.ts'), 'utf8'),
  ]);

  assert.match(migration, /CREATE OR REPLACE FUNCTION public\.set_life_rule_status/i);
  assert.match(migration, /p_status NOT IN \('active', 'paused'\)/i);
  assert.match(migration, /pg_advisory_xact_lock/i);
  assert.match(migration, /auth\.uid\(\)/i);
  assert.match(
    migration,
    /REVOKE ALL ON FUNCTION public\.set_life_rule_status\(text\) FROM PUBLIC, anon/i,
  );
  assert.match(endpoint, /req\.method === 'PATCH'/);
  assert.match(endpoint, /\.rpc\('set_life_rule_status'/);
  assert.match(endpoint, /\.in\('status', \['active', 'paused'\]\)/);
});
