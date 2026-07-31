import { TracksRepository } from '../repositories/TracksRepository.ts';
import {
  TrackPayload,
  TrackPatchPayload,
  TrackDayPayload,
} from '../validators/tracks.schema.ts';
import {
  editorialReadinessIssues,
  isEditoriallyPublished,
  publicationEditorialStatus,
} from '../editorial.ts';

export class TracksService {
  constructor(private readonly tracksRepository: TracksRepository) {}

  async listAllTracks() {
    return this.tracksRepository.findAllTracks();
  }

  async getTrackById(id: string) {
    return this.tracksRepository.findTrackById(id);
  }

  async createTrack(payload: TrackPayload) {
    if (payload.published_at) {
      throw new Error('CANNOT_PUBLISH_EMPTY_TRACK');
    }

    return this.tracksRepository.createTrack({
      ...payload,
      active: false,
      published_at: null,
      editorial_status: 'draft',
      version: 1,
    });
  }

  async updateTrack(id: string, payload: TrackPatchPayload) {
    const existing = await this.tracksRepository.findTrackById(id);
    if (!existing) {
      throw new Error('TRACK_NOT_FOUND');
    }

    const normalized: TrackPatchPayload = { ...payload };
    const restoring = existing.archived_at && payload.archived_at === null;

    if (existing.archived_at && !restoring) {
      throw new Error('TRACK_ARCHIVED');
    }

    if (restoring) {
      normalized.active = false;
      normalized.published_at = null;
      normalized.editorial_status = 'draft';
    }

    if (normalized.archived_at) {
      return this.archiveTrack(id);
    }

    if (
      normalized.editorial_status === 'published'
      || normalized.editorial_status === 'scheduled'
      || normalized.editorial_status === 'archived'
    ) {
      throw new Error('EDITORIAL_STATUS_MANAGED');
    }

    const immutableFields: Array<keyof TrackPatchPayload> = [
      'title',
      'description',
      'theme',
      'tags',
      'cover_url',
      'is_premium',
      'display_order',
      'version',
      'author_name',
      'source_reference',
      'rights_status',
      'rights_holder',
      'license_name',
      'reviewer_name',
      'reviewed_at',
      'review_notes',
      'editorial_status',
    ];
    const immutableChanged = immutableFields.some((field) => {
      if (payload[field] === undefined) return false;
      return JSON.stringify(payload[field]) !== JSON.stringify(existing[field]);
    });

    const versionedFields: Array<keyof TrackPatchPayload> = [
      'title',
      'description',
      'theme',
      'tags',
      'cover_url',
      'is_premium',
      'display_order',
      'author_name',
      'source_reference',
      'rights_status',
      'rights_holder',
      'license_name',
      'reviewer_name',
      'reviewed_at',
      'review_notes',
    ];
    const versionedChanged = versionedFields.some((field) => {
      if (payload[field] === undefined) return false;
      return JSON.stringify(payload[field]) !== JSON.stringify(existing[field]);
    });

    const [open, completed] = await Promise.all([
      this.tracksRepository.isTrackInProgress(id),
      this.tracksRepository.isTrackCompletedByUser(id),
    ]);
    if (immutableChanged && (open || completed)) {
      throw new Error('TRACK_VERSION_CONFLICT');
    }

    const publicationWithdrawn =
      isEditoriallyPublished(existing)
      && (
        normalized.active === false
        || normalized.published_at === null
        || (
          normalized.editorial_status !== undefined
          && !['scheduled', 'published'].includes(
            normalized.editorial_status,
          )
        )
      );
    if (publicationWithdrawn && open) {
      throw new Error('TRACK_IN_USE');
    }

    if (
      normalized.editorial_status === 'approved'
      && editorialReadinessIssues({ ...existing, ...normalized }).length > 0
    ) {
      throw new Error('EDITORIAL_NOT_READY');
    }

    if (versionedChanged) {
      normalized.version = Number(existing.version || 1) + 1;

      if (
        isEditoriallyPublished(existing)
        || existing.editorial_status === 'approved'
      ) {
        if (payload.published_at) {
          throw new Error('EDITORIAL_REVIEW_REQUIRED');
        }
        normalized.active = false;
        normalized.published_at = null;
        normalized.editorial_status = 'draft';
        normalized.reviewer_name = '';
        normalized.reviewed_at = null;
        normalized.review_notes = '';
      }
    } else if (normalized.version !== undefined) {
      // A versão é consequência de uma alteração editorial.
      delete normalized.version;
    }

    const nextPublishedAt =
      normalized.published_at === undefined
        ? existing.published_at
        : normalized.published_at;
    const publicationRequested = Boolean(
      nextPublishedAt
      && !versionedChanged
      && (
        normalized.published_at !== undefined
        || normalized.active === true
      )
      && (
        !isEditoriallyPublished(existing)
        || existing.active !== true
        || normalized.published_at !== existing.published_at
      ),
    );

    if (publicationRequested) {
      if (editorialReadinessIssues({ ...existing, ...normalized }).length > 0) {
        throw new Error('EDITORIAL_NOT_READY');
      }

      const days = await this.tracksRepository.findDaysByTrackId(id);
      await this.assertDaysReadyForPublication(
        { ...existing, ...normalized },
        days,
        nextPublishedAt,
      );
      normalized.active = true;
      normalized.editorial_status = publicationEditorialStatus(nextPublishedAt);
    }

    if (normalized.published_at === null) {
      normalized.active = false;
      if (
        isEditoriallyPublished(existing)
        && normalized.editorial_status === undefined
      ) {
        normalized.editorial_status = 'approved';
      }
    } else if (
      normalized.active === false
      && normalized.published_at === undefined
      && !isEditoriallyPublished(existing)
    ) {
      // Limpa flags legadas de publicação ao salvar um rascunho editorial.
      normalized.published_at = null;
    }

    if (normalized.active === true && !nextPublishedAt) {
      throw new Error('TRACK_NOT_PUBLISHED');
    }

    return this.tracksRepository.updateTrack(id, normalized);
  }

  async archiveTrack(id: string) {
    const existing = await this.tracksRepository.findTrackById(id);
    if (!existing) {
      throw new Error('TRACK_NOT_FOUND');
    }
    if (existing.archived_at) {
      return existing;
    }

    const open = await this.tracksRepository.isTrackInProgress(id);
    if (open) {
      throw new Error('TRACK_IN_USE');
    }

    return this.tracksRepository.archiveTrack(id);
  }

  async listDaysByTrackId(trackId: string) {
    return this.tracksRepository.findDaysByTrackId(trackId);
  }

  async getDayById(id: string) {
    return this.tracksRepository.findDayById(id);
  }

  async createDay(payload: TrackDayPayload) {
    await this.assertTrackContentMutable(payload.track_id);
    await this.validateMediaTypes(payload);

    try {
      return await this.tracksRepository.createDay(payload);
    } catch (error: any) {
      if (error.message === 'DAY_DUPLICATED') {
        throw new Error('DAY_DUPLICATED');
      }
      throw error;
    }
  }

  async updateDay(id: string, payload: TrackDayPayload) {
    const existing = await this.tracksRepository.findDayById(id);
    if (!existing) {
      throw new Error('DAY_NOT_FOUND');
    }

    await this.assertTrackContentMutable(existing.track_id);
    const isCompleted = await this.tracksRepository.isDayCompleted(
      existing.track_id,
      existing.day_number,
    );
    if (isCompleted) {
      throw new Error('DAY_COMPLETED');
    }

    await this.validateMediaTypes(payload);

    try {
      return await this.tracksRepository.updateDay(id, payload);
    } catch (error: any) {
      if (error.message === 'DAY_DUPLICATED') {
        throw new Error('DAY_DUPLICATED');
      }
      throw error;
    }
  }

  async archiveDay(id: string) {
    const existing = await this.tracksRepository.findDayById(id);
    if (!existing) {
      throw new Error('DAY_NOT_FOUND');
    }

    await this.assertTrackContentMutable(existing.track_id);
    const isCompleted = await this.tracksRepository.isDayCompleted(
      existing.track_id,
      existing.day_number,
    );
    if (isCompleted) {
      throw new Error('DAY_COMPLETED');
    }

    return this.tracksRepository.archiveDay(id);
  }

  private async assertTrackContentMutable(trackId: string) {
    const track = await this.tracksRepository.findTrackById(trackId);
    if (!track) {
      throw new Error('TRACK_NOT_FOUND');
    }
    if (isEditoriallyPublished(track)) {
      throw new Error('TRACK_PUBLISHED_IMMUTABLE');
    }

    const [open, completed] = await Promise.all([
      this.tracksRepository.isTrackInProgress(trackId),
      this.tracksRepository.isTrackCompletedByUser(trackId),
    ]);
    if (open || completed) {
      throw new Error('TRACK_VERSION_CONFLICT');
    }
  }

  private async assertDaysReadyForPublication(
    track: Record<string, any>,
    days: Array<Record<string, any>>,
    publishedAt: string,
  ) {
    const expectedDays = new Set([1, 2, 3, 4, 5, 6, 7]);
    const completeText = (value: unknown) =>
      typeof value === 'string' && value.trim().length > 0;

    for (const day of days) {
      expectedDays.delete(Number(day.day_number));
      const complete =
        completeText(day.title)
        && completeText(day.introduction)
        && completeText(day.reflection)
        && completeText(day.main_prayer)
        && completeText(day.spiritual_practice)
        && completeText(day.closing_message);
      if (!complete) {
        throw new Error('TRACK_DAYS_NOT_READY');
      }
    }

    if (days.length !== 7 || expectedDays.size > 0) {
      throw new Error('TRACK_INCOMPLETE');
    }

    const mediaReferences = days.flatMap((day) => [
      day.audio_content_id
        ? { id: day.audio_content_id, type: 'audio' }
        : null,
      day.video_content_id
        ? { id: day.video_content_id, type: 'video' }
        : null,
      day.pdf_content_id
        ? { id: day.pdf_content_id, type: 'pdf' }
        : null,
    ]).filter(Boolean) as Array<{ id: string; type: string }>;

    if (mediaReferences.length === 0) return;

    const media = await this.tracksRepository.findContentItemsByIds(
      mediaReferences.map((item) => item.id),
    );
    const mediaById = new Map(media.map((item) => [item.id, item]));
    const publicationTime = Date.parse(publishedAt);

    for (const reference of mediaReferences) {
      const item = mediaById.get(reference.id);
      const availableAtPublication =
        item
        && item.content_type === reference.type
        && item.active === true
        && ['scheduled', 'published'].includes(item.editorial_status)
        && item.published_at
        && Date.parse(item.published_at) <= publicationTime
        && !item.archived_at;
      if (!availableAtPublication) {
        throw new Error('TRACK_MEDIA_NOT_READY');
      }
      if (track.is_premium === false && item.is_premium !== false) {
        throw new Error('FREE_TRACK_PREMIUM_MEDIA');
      }
    }
  }

  private async validateMediaTypes(payload: TrackDayPayload) {
    if (payload.audio_content_id) {
      const valid = await this.tracksRepository.checkContentType(
        payload.audio_content_id,
        'audio',
      );
      if (!valid) throw new Error('INVALID_AUDIO_CONTENT');
    }
    if (payload.video_content_id) {
      const valid = await this.tracksRepository.checkContentType(
        payload.video_content_id,
        'video',
      );
      if (!valid) throw new Error('INVALID_VIDEO_CONTENT');
    }
    if (payload.pdf_content_id) {
      const valid = await this.tracksRepository.checkContentType(
        payload.pdf_content_id,
        'pdf',
      );
      if (!valid) throw new Error('INVALID_PDF_CONTENT');
    }
  }
}
