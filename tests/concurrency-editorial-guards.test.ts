import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (relativePath: string) =>
  readFile(path.join(root, relativePath), 'utf8');

test('autosave is bound to the exact progress, track, day and version', async () => {
  const [migration, endpoint, completeEndpoint, player] = await Promise.all([
    read('supabase/migrations/20260730134000_track_progress_concurrency.sql'),
    read('api/user/tracks/progress.ts'),
    read('api/user/tracks/complete-day.ts'),
    read('apps/web/src/pages/RoutinePage.jsx'),
  ]);

  for (const identity of [
    'p_expected_progress_id',
    'p_expected_track_id',
    'p_expected_day',
    'p_expected_track_version',
  ]) {
    assert.match(migration, new RegExp(identity, 'i'));
    assert.match(
      `${endpoint}\n${completeEndpoint}`,
      new RegExp(identity, 'i'),
    );
  }

  assert.match(migration, /STALE_TRACK_PROGRESS/i);
  assert.match(
    migration,
    /v_saved_step\s*:=\s*GREATEST\(\s*v_progress\.last_step_index,\s*p_step_index/is,
  );
  assert.match(migration, /last_step_index\s*=\s*v_saved_step/i);
  assert.match(migration, /FOR UPDATE OF progress/i);
  assert.match(player, /progress_id:\s*progressId/i);
  assert.match(player, /track_version:\s*trackVersion/i);
  assert.match(player, /complete-day', progressIdentity/i);
});

test('database guards serialize publication, day edits and consumed content', async () => {
  const migration = await read(
    'supabase/migrations/20260730135000_editorial_mutation_guards.sql',
  );

  assert.match(migration, /prayer_tracks_mutation_guard/i);
  assert.match(migration, /prayer_track_days_mutation_guard/i);
  assert.match(migration, /content_items_mutation_guard/i);
  assert.match(migration, /pg_advisory_xact_lock[\s\S]+7301/i);
  assert.match(migration, /pg_advisory_xact_lock[\s\S]+7302/i);
  assert.match(migration, /TRACK_PUBLISHED_IMMUTABLE/i);
  assert.match(migration, /TRACK_VERSION_CONFLICT/i);
  assert.match(migration, /CONTENT_VERSION_CONFLICT/i);
  assert.match(migration, /v_ready_day_count\s*<>\s*7/i);
  assert.match(migration, /NEW\.is_premium = false[\s\S]+content\.is_premium/is);
  assert.match(
    migration,
    /CREATE OR REPLACE FUNCTION public\.save_content_progress[\s\S]+pg_advisory_xact_lock/is,
  );
});

test('service publication gate checks complete days and available media', async () => {
  const [service, repository, contentService] = await Promise.all([
    read('lib/server/services/tracksService.ts'),
    read('lib/server/repositories/TracksRepository.ts'),
    read('lib/server/services/contentService.ts'),
  ]);

  assert.match(service, /assertDaysReadyForPublication/i);
  assert.match(service, /TRACK_DAYS_NOT_READY/i);
  assert.match(service, /TRACK_MEDIA_NOT_READY/i);
  assert.match(service, /FREE_TRACK_PREMIUM_MEDIA/i);
  assert.match(service, /TRACK_PUBLISHED_IMMUTABLE/i);
  assert.match(repository, /findContentItemsByIds/i);
  assert.match(
    `${service}\n${contentService}`,
    /reviewer_name[\s\S]+reviewed_at[\s\S]+review_notes/i,
  );
});
