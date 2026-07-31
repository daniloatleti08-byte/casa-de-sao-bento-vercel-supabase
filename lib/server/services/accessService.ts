/**
 * Regra canônica de acesso a conteúdo.
 *
 * Todos os endpoints de mídia passam por este serviço. O repositório usa
 * service_role, então as condições de publicação e assinatura são verificadas
 * novamente aqui, mesmo que as policies RLS também as imponham aos clientes.
 */
import {
  decidePremiumAccess,
  type SubscriptionEntitlement,
} from './entitlement.ts';

export type AccessResult =
  | {
      type: 'storage';
      content_type: string;
      signed_url: string;
      expires_in_seconds: number;
    }
  | {
      type: 'vimeo';
      content_type: 'video';
      external_video_id: string;
    };

type PublishedContent = {
  active: boolean;
  archived_at: string | null;
  published_at: string | null;
  editorial_status: string;
  is_premium: boolean;
  content_type: string;
  media_provider: string;
  external_video_id: string | null;
  storage_path: string | null;
};

export interface ContentAccessRepository {
  findPublishedContentById(contentId: string): Promise<PublishedContent | null>;
  findSubscription(userId: string): Promise<SubscriptionEntitlement | null>;
  createSignedDownloadUrl(storagePath: string): Promise<string>;
}

export type ContentAccessErrorCode =
  | 'CONTENT_NOT_FOUND'
  | 'CONTENT_NOT_CONFIGURED'
  | 'ACCESS_DENIED'
  | 'SUBSCRIPTION_EXPIRED';

export class ContentAccessError extends Error {
  constructor(public readonly code: ContentAccessErrorCode) {
    super(code);
    this.name = 'ContentAccessError';
  }
}

export class AccessService {
  constructor(private readonly storageRepository: ContentAccessRepository) {}

  async getContentAccess(
    contentId: string,
    userId: string,
    now: Date = new Date(),
  ): Promise<AccessResult> {
    const content = await this.storageRepository.findPublishedContentById(contentId);
    const publishedAt = content?.published_at
      ? Date.parse(content.published_at)
      : Number.NaN;

    if (
      !content
      || !content.active
      || !['scheduled', 'published'].includes(content.editorial_status)
      || content.archived_at !== null
      || !Number.isFinite(publishedAt)
      || publishedAt > now.getTime()
    ) {
      throw new ContentAccessError('CONTENT_NOT_FOUND');
    }

    if (content.is_premium) {
      const subscription = await this.storageRepository.findSubscription(userId);
      const decision = decidePremiumAccess(subscription, now);
      if (!decision.allowed) {
        throw new ContentAccessError(
          decision.reason === 'missing_subscription'
            ? 'ACCESS_DENIED'
            : 'SUBSCRIPTION_EXPIRED',
        );
      }
    }

    if (content.media_provider === 'vimeo') {
      if (
        content.content_type !== 'video'
        || !content.external_video_id
        || !/^\d{5,20}$/.test(content.external_video_id)
      ) {
        throw new ContentAccessError('CONTENT_NOT_CONFIGURED');
      }

      return {
        type: 'vimeo',
        content_type: 'video',
        external_video_id: content.external_video_id,
      };
    }

    if (
      content.media_provider !== 'supabase'
      || !content.storage_path
      || content.storage_path.startsWith('/')
      || content.storage_path.includes('..')
    ) {
      throw new ContentAccessError('CONTENT_NOT_CONFIGURED');
    }

    const signedUrl = await this.storageRepository.createSignedDownloadUrl(
      content.storage_path,
    );

    return {
      type: 'storage',
      content_type: content.content_type,
      signed_url: signedUrl,
      expires_in_seconds: 3600,
    };
  }
}
