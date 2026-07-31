import { ContentRepository } from '../repositories/ContentRepository.ts';
import {
  ContentItemPayload,
  ContentItemPatchPayload,
} from '../validators/content.schema.ts';
import {
  editorialReadinessIssues,
  isEditoriallyPublished,
  publicationEditorialStatus,
} from '../editorial.ts';

export class ContentService {
  constructor(private readonly contentRepository: ContentRepository) {}

  async listAll() {
    return this.contentRepository.findAll();
  }

  async getById(id: string) {
    return this.contentRepository.findById(id);
  }

  async create(payload: ContentItemPayload) {
    return this.contentRepository.create({
      ...payload,
      active: false,
      published_at: null,
      editorial_status: 'draft',
      version: 1,
    });
  }

  async update(id: string, payload: ContentItemPatchPayload) {
    const existing = await this.contentRepository.findById(id);
    if (!existing) {
      throw new Error('CONTENT_NOT_FOUND');
    }

    const normalized: ContentItemPatchPayload = { ...payload };
    const restoring = existing.archived_at && payload.archived_at === null;

    if (existing.archived_at && !restoring) {
      throw new Error('CONTENT_ARCHIVED');
    }

    if (restoring) {
      normalized.active = false;
      normalized.published_at = null;
      normalized.editorial_status = 'draft';
    }

    if (normalized.archived_at) {
      return this.archive(id);
    }

    if (
      normalized.editorial_status === 'published'
      || normalized.editorial_status === 'scheduled'
      || normalized.editorial_status === 'archived'
    ) {
      throw new Error('EDITORIAL_STATUS_MANAGED');
    }

    const immutableFields: Array<keyof ContentItemPatchPayload> = [
      'title',
      'description',
      'content_type',
      'category',
      'tags',
      'text_content',
      'media_provider',
      'storage_path',
      'external_video_id',
      'external_url',
      'thumbnail_path',
      'duration_seconds',
      'is_premium',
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

    const versionedFields: Array<keyof ContentItemPatchPayload> = [
      'title',
      'description',
      'content_type',
      'category',
      'tags',
      'text_content',
      'media_provider',
      'storage_path',
      'external_video_id',
      'external_url',
      'thumbnail_path',
      'duration_seconds',
      'is_premium',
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
    const inUse =
      (immutableChanged || publicationWithdrawn)
      && await this.contentRepository.isContentInUse(id);

    if (inUse) {
      throw new Error('CONTENT_VERSION_CONFLICT');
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
      delete normalized.version;
    }

    if (normalized.active === true && normalized.published_at === undefined) {
      normalized.published_at =
        existing.published_at ?? new Date().toISOString();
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

    const nextState = { ...existing, ...normalized };
    this.assertStructurallyValid(nextState, publicationRequested);

    if (publicationRequested) {
      if (editorialReadinessIssues(nextState).length > 0) {
        throw new Error('EDITORIAL_NOT_READY');
      }
      normalized.active = true;
      normalized.editorial_status = publicationEditorialStatus(nextPublishedAt);
    }

    if (normalized.active === false) {
      if (normalized.published_at === undefined) {
        normalized.published_at = null;
      }
      if (
        isEditoriallyPublished(existing)
        && normalized.editorial_status === undefined
      ) {
        normalized.editorial_status = 'approved';
      }
    }

    return this.contentRepository.update(id, normalized);
  }

  async archive(id: string) {
    const existing = await this.contentRepository.findById(id);
    if (!existing) {
      throw new Error('CONTENT_NOT_FOUND');
    }
    if (existing.archived_at) {
      return existing;
    }

    const [isLinked, isInUse] = await Promise.all([
      this.contentRepository.isLinkedToTrackDay(id),
      this.contentRepository.isContentInUse(id),
    ]);
    if (isLinked || isInUse) {
      throw new Error('CONTENT_IN_USE');
    }

    return this.contentRepository.archive(id);
  }

  private assertStructurallyValid(
    content: Record<string, any>,
    publicationRequested: boolean,
  ) {
    if (
      content.content_type !== 'text'
      && content.media_provider === 'supabase'
      && !content.storage_path
    ) {
      throw new Error('INVALID_CONTENT_STATE');
    }

    if (!publicationRequested) return;

    if (content.content_type === 'text' && !content.text_content?.trim()) {
      throw new Error('INVALID_CONTENT_STATE');
    }
    if (
      content.media_provider === 'vimeo'
      && (
        content.content_type !== 'video'
        || !content.external_video_id?.trim()
      )
    ) {
      throw new Error('INVALID_CONTENT_STATE');
    }
  }
}
