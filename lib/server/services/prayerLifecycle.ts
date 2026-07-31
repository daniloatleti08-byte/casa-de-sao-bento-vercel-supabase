export type TrackCandidate = {
  id: string;
  title: string;
  tags: string[] | null;
  is_premium: boolean;
  display_order: number | null;
  version: number | null;
};

export const LIFE_RULE_PERIODS = new Set([
  'morning',
  'midday',
  'evening',
  'anytime',
]);

export const LIFE_RULE_PRACTICE_TYPES = new Set([
  'prayer',
  'silence',
  'scripture',
  'intention',
  'examen',
  'track',
  'custom',
]);

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function normalizedTags(tags: string[] | null | undefined) {
  return new Set(
    (tags || [])
      .filter((tag): tag is string => typeof tag === 'string')
      .map((tag) => tag.trim().toLocaleLowerCase('pt-BR'))
      .filter(Boolean),
  );
}

export function recommendationFor(
  track: TrackCandidate,
  prayerTags: string[],
) {
  const wanted = normalizedTags(prayerTags);
  const matches = (track.tags || []).filter(
    (tag) =>
      typeof tag === 'string'
      && wanted.has(tag.trim().toLocaleLowerCase('pt-BR')),
  );

  if (matches.length > 0) {
    return `Recomendado por suas preferências: ${matches
      .slice(0, 2)
      .join(' e ')}.`;
  }

  return 'Um primeiro passo sereno para cultivar constância na oração.';
}

export function rankTrack(track: TrackCandidate, prayerTags: string[]) {
  const wanted = normalizedTags(prayerTags);
  const matchCount = (track.tags || []).filter(
    (tag) =>
      typeof tag === 'string'
      && wanted.has(tag.trim().toLocaleLowerCase('pt-BR')),
  ).length;

  return matchCount * 1000 - (track.display_order || 0);
}

function integerBetween(
  value: unknown,
  minimum: number,
  maximum: number,
  fallback: number,
) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(maximum, Math.max(minimum, Math.trunc(parsed)));
}

function normalizedTime(value: unknown) {
  return typeof value === 'string' && TIME_PATTERN.test(value)
    ? value
    : null;
}

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as UnknownRecord
    : {};
}

export function normalizeLifeRulePayload(input: unknown) {
  const body = asRecord(input);
  const rawName =
    typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const preferredPeriod =
    typeof body.preferred_period === 'string'
    && LIFE_RULE_PERIODS.has(body.preferred_period)
      ? body.preferred_period
      : 'anytime';
  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 12) : [];

  const items = rawItems.map((rawItem, index) => {
    const item = asRecord(rawItem);
    const rawLabel =
      typeof item.label === 'string' ? item.label.trim().slice(0, 100) : '';

    return {
      label: rawLabel || 'Momento de oração',
      practice_type:
        typeof item.practice_type === 'string'
        && LIFE_RULE_PRACTICE_TYPES.has(item.practice_type)
          ? item.practice_type
          : 'prayer',
      period:
        typeof item.period === 'string' && LIFE_RULE_PERIODS.has(item.period)
          ? item.period
          : 'anytime',
      scheduled_time: normalizedTime(item.scheduled_time),
      estimated_minutes: integerBetween(
        item.estimated_minutes,
        1,
        120,
        5,
      ),
      position: index,
      enabled: item.enabled !== false,
    };
  });

  return {
    name: rawName || 'Regra Essencial',
    preferred_period: preferredPeriod,
    preferred_time: normalizedTime(body.preferred_time),
    estimated_minutes: integerBetween(
      body.estimated_minutes,
      1,
      120,
      5,
    ),
    items,
  };
}
