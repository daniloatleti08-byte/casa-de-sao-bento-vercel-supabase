export type ContentVisibilityRecord = {
  active?: boolean | null;
  archived_at?: string | null;
  published_at?: string | null;
  editorial_status?: string | null;
  is_premium?: boolean | null;
};

const PUBLISHED_EDITORIAL_STATES = new Set(['scheduled', 'published']);

/**
 * Conservador por desenho: flags ausentes, datas inválidas e classificação
 * Premium nula nunca viram conteúdo gratuito/publicado por acidente.
 */
export function isPublishedContent(
  content: ContentVisibilityRecord | null | undefined,
  now: Date = new Date(),
) {
  const publishedAt = content?.published_at
    ? Date.parse(content.published_at)
    : Number.NaN;

  return (
    content?.active === true
    && content.archived_at === null
    && typeof content.editorial_status === 'string'
    && PUBLISHED_EDITORIAL_STATES.has(content.editorial_status)
    && Number.isFinite(publishedAt)
    && publishedAt <= now.getTime()
  );
}

export function isPremiumContent(
  content: Pick<ContentVisibilityRecord, 'is_premium'>,
) {
  return content.is_premium !== false;
}

export function canReadContent(
  content: ContentVisibilityRecord | null | undefined,
  premiumAccess: boolean,
  now: Date = new Date(),
) {
  return (
    isPublishedContent(content, now)
    && (!isPremiumContent(content || {}) || premiumAccess)
  );
}
