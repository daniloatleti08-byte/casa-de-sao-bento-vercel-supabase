import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (relativePath: string) =>
  readFile(path.join(root, relativePath), 'utf8');

test('account export uses real ordering columns and includes legacy daily routines', async () => {
  const endpoint = await read('api/account/export.ts');

  assert.match(
    endpoint,
    /from\('user_track_progress'\)[\s\S]+?order\('started_at'/i,
  );
  assert.match(
    endpoint,
    /from\('routine_completions'\)[\s\S]+?order\('date'/i,
  );
  assert.match(endpoint, /legacy_daily_routines[\s\S]+from\('user_daily_routines'\)/i);
});

test('current journey fails closed when its editorial state is unavailable', async () => {
  const endpoint = await read('api/user/tracks/current.ts');

  assert.match(
    endpoint,
    /version,\s*editorial_status,\s*published_at/i,
  );
  assert.match(
    endpoint,
    /!\['scheduled',\s*'published'\]\.includes\(trackData\.editorial_status\)/i,
  );
});

test('physical media deletion also checks historical consumption', async () => {
  const [service, storageRepository, contentRepository] = await Promise.all([
    read('lib/server/services/uploadService.ts'),
    read('lib/server/repositories/StorageRepository.ts'),
    read('lib/server/repositories/ContentRepository.ts'),
  ]);

  assert.match(
    service,
    /isContentLinked\(contentId\)[\s\S]+isContentInUse\(contentId\)/i,
  );

  for (const repository of [storageRepository, contentRepository]) {
    assert.match(repository, /from\('user_track_progress'\)/i);
    assert.match(repository, /from\('user_track_history'\)/i);
    assert.match(repository, /from\('prayer_tracks'\)[\s\S]+editorial_status/i);
  }
});
