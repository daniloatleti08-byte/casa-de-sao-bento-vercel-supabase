import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY ||= 'test-service-role-key';

const { UploadService } = await import('../lib/server/services/uploadService.ts');
const { ContentService } = await import('../lib/server/services/contentService.ts');
const { TracksService } = await import('../lib/server/services/tracksService.ts');
const {
  trackDaySchema,
  trackPatchSchema,
} = await import('../lib/server/validators/tracks.schema.ts');
const {
  contentItemPatchSchema,
} = await import('../lib/server/validators/content.schema.ts');

test('signed upload response preserves the Supabase upload token', async () => {
  const repository = {
    async createSignedUploadUrl() {
      return {
        storagePath: 'premium-content/audios/example.mp3',
        signedUrl: 'https://example.test/upload',
        token: 'signed-upload-token',
      };
    },
  };

  const service = new UploadService(repository);
  const result = await service.requestSignedUrl({
    file_name: 'oracao.mp3',
    mime_type: 'audio/mpeg',
    file_size: 1024,
    title: 'Oração da manhã',
    is_thumbnail: false,
  });

  assert.deepEqual(result, {
    storage_path: 'premium-content/audios/example.mp3',
    signed_url: 'https://example.test/upload',
    token: 'signed-upload-token',
    expires_in_seconds: 300,
  });
});

test('explicit upload deletion archives, removes the object and removes the row', async () => {
  const calls = [];
  const repository = {
    async findContentById() {
      return {
        id: 'content-id',
        media_provider: 'supabase',
        storage_path: 'premium-content/audios/example.mp3',
      };
    },
    async isContentLinked() {
      return false;
    },
    async isContentInUse() {
      return false;
    },
    async archiveContentForDeletion(id) {
      calls.push(['archive', id]);
    },
    async deleteStorageFile(path) {
      calls.push(['storage', path]);
    },
    async deleteContentRecord(id) {
      calls.push(['record', id]);
    },
  };

  const service = new UploadService(repository);
  await service.deleteUpload('content-id');

  assert.deepEqual(calls, [
    ['archive', 'content-id'],
    ['storage', 'premium-content/audios/example.mp3'],
    ['record', 'content-id'],
  ]);
});

test('linked content cannot be physically deleted', async () => {
  let mutationCalled = false;
  const repository = {
    async findContentById() {
      return { id: 'content-id', media_provider: 'vimeo' };
    },
    async isContentLinked() {
      return true;
    },
    async archiveContentForDeletion() {
      mutationCalled = true;
    },
  };

  const service = new UploadService(repository);
  await assert.rejects(
    () => service.deleteUpload('content-id'),
    /CONTENT_IN_USE/,
  );
  assert.equal(mutationCalled, false);
});

test('consumed content cannot be physically deleted even without a track link', async () => {
  let mutationCalled = false;
  const repository = {
    async findContentById() {
      return { id: 'content-id', media_provider: 'supabase' };
    },
    async isContentLinked() {
      return false;
    },
    async isContentInUse() {
      return true;
    },
    async archiveContentForDeletion() {
      mutationCalled = true;
    },
  };

  const service = new UploadService(repository);
  await assert.rejects(
    () => service.deleteUpload('content-id'),
    /CONTENT_IN_USE/,
  );
  assert.equal(mutationCalled, false);
});

test('restoring archived content always returns it as an unpublished draft', async () => {
  let updatePayload;
  const repository = {
    async findById() {
      return {
        id: 'content-id',
        media_provider: 'supabase',
        storage_path: 'premium-content/pdfs/example.pdf',
        archived_at: '2026-07-29T12:00:00.000Z',
        active: false,
        published_at: '2026-07-20T12:00:00.000Z',
      };
    },
    async update(_id, payload) {
      updatePayload = payload;
      return payload;
    },
  };

  const service = new ContentService(repository);
  await service.update('content-id', { archived_at: null });

  assert.deepEqual(updatePayload, {
    archived_at: null,
    active: false,
    published_at: null,
    editorial_status: 'draft',
  });
});

test('publishing a complete track is a partial update and activates it', async () => {
  let updatePayload;
  const repository = {
    async findTrackById() {
      return {
        id: 'track-id',
        title: 'Caminho',
        theme: 'Confiança',
        archived_at: null,
        published_at: null,
        active: false,
        version: 1,
        author_name: 'Equipe editorial',
        source_reference: 'Documento editorial interno 1',
        rights_status: 'original',
        reviewer_name: 'Pessoa revisora',
        reviewed_at: '2026-07-29T10:00:00.000Z',
        editorial_status: 'approved',
      };
    },
    async isTrackInProgress() {
      return false;
    },
    async isTrackCompletedByUser() {
      return false;
    },
    async findDaysByTrackId() {
      return Array.from({ length: 7 }, (_, index) => ({
        day_number: index + 1,
        title: `Dia ${index + 1}`,
        introduction: 'Introdução completa',
        reflection: 'Reflexão completa',
        main_prayer: 'Oração completa',
        spiritual_practice: 'Prática completa',
        closing_message: 'Mensagem completa',
        audio_content_id: null,
        video_content_id: null,
        pdf_content_id: null,
      }));
    },
    async findContentItemsByIds() {
      return [];
    },
    async updateTrack(_id, payload) {
      updatePayload = payload;
      return payload;
    },
  };

  const service = new TracksService(repository);
  const publishedAt = '2026-07-30T12:00:00.000Z';
  await service.updateTrack('track-id', { published_at: publishedAt });

  assert.deepEqual(updatePayload, {
    published_at: publishedAt,
    active: true,
    editorial_status: 'published',
  });
});

test('track PATCH validation does not inject create defaults', () => {
  const result = trackPatchSchema.parse({
    published_at: '2026-07-30T12:00:00.000Z',
  });

  assert.deepEqual(result, {
    published_at: '2026-07-30T12:00:00.000Z',
  });
});

test('content PATCH validation does not inject governance defaults', () => {
  const result = contentItemPatchSchema.parse({
    reviewer_name: 'Pessoa revisora',
  });

  assert.deepEqual(result, {
    reviewer_name: 'Pessoa revisora',
  });
});

test('content cannot be published before explicit editorial approval', async () => {
  const repository = {
    async findById() {
      return {
        id: 'content-id',
        content_type: 'text',
        text_content: 'Conteúdo de teste.',
        media_provider: 'supabase',
        archived_at: null,
        active: false,
        published_at: null,
        editorial_status: 'draft',
        rights_status: 'unverified',
      };
    },
    async isContentInUse() {
      return false;
    },
  };

  const service = new ContentService(repository);
  await assert.rejects(
    () => service.update('content-id', { active: true }),
    /EDITORIAL_NOT_READY/,
  );
});

test('content already used is immutable', async () => {
  let updateCalled = false;
  const repository = {
    async findById() {
      return {
        id: 'content-id',
        title: 'Versão original',
        content_type: 'text',
        text_content: 'Conteúdo.',
        media_provider: 'supabase',
        archived_at: null,
        version: 1,
      };
    },
    async isContentInUse() {
      return true;
    },
    async update() {
      updateCalled = true;
    },
  };

  const service = new ContentService(repository);
  await assert.rejects(
    () => service.update('content-id', { title: 'Alteração indevida' }),
    /CONTENT_VERSION_CONFLICT/,
  );
  assert.equal(updateCalled, false);
});

test('paused journeys are treated as open for track immutability', async () => {
  const source = await readFile(
    new URL('../lib/server/repositories/TracksRepository.ts', import.meta.url),
    'utf8',
  );

  assert.match(
    source,
    /\.in\('status',\s*\['in_progress',\s*'paused'\]\)/,
  );
});

test('editorial migration and local seed use conservative defaults', async () => {
  const [migration, seed] = await Promise.all([
    readFile(
      new URL(
        '../supabase/migrations/20260730120000_editorial_governance.sql',
        import.meta.url,
      ),
      'utf8',
    ),
    readFile(new URL('../supabase/seed.sql', import.meta.url), 'utf8'),
  ]);

  assert.match(migration, /author_name text not null default ''/i);
  assert.match(migration, /rights_status text not null default 'unverified'/i);
  assert.match(migration, /editorial_status text not null default 'draft'/i);
  assert.match(
    migration,
    /editorial_status in \('scheduled', 'published'\)/i,
  );
  assert.match(seed, /active[\s\S]+false/i);
  assert.match(seed, /editorial_status[\s\S]+'draft'/i);
  assert.doesNotMatch(seed, /'approved'|'published'/i);
});

test('track-day contract accepts database field names and rejects legacy editor names', () => {
  const base = {
    track_id: '44780815-4529-4a23-9fd5-4cfeec18cdea',
    day_number: 1,
    title: 'Escuta',
  };

  const current = trackDaySchema.safeParse({
    ...base,
    intention_prompt: 'Entregar o dia',
    closing_message: 'Permaneça em paz',
    estimated_minutes: 10,
  });
  const legacy = trackDaySchema.safeParse({
    ...base,
    intention: 'Entregar o dia',
    closing: 'Permaneça em paz',
    duration_minutes: 10,
  });

  assert.equal(current.success, true);
  assert.equal(legacy.success, false);
});
