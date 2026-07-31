export type CompletionRow = {
  completed_at: string;
};

function saoPauloDateParts(value: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);

  const byType = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );

  return {
    year: Number(byType.year),
    month: Number(byType.month),
    day: Number(byType.day),
  };
}

export function getSaoPauloDateKey(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const { year, month, day } = saoPauloDateParts(date);
  return [
    String(year).padStart(4, '0'),
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-');
}

export function getRollingSaoPauloDateKeys(
  now = new Date(),
  numberOfDays = 7,
) {
  const { year, month, day } = saoPauloDateParts(now);
  const keys = new Set<string>();

  for (let offset = 0; offset < numberOfDays; offset += 1) {
    const calendarDate = new Date(Date.UTC(year, month - 1, day - offset));
    keys.add(calendarDate.toISOString().slice(0, 10));
  }

  return keys;
}

export function summarizeRecentCompletions(
  rows: CompletionRow[] = [],
  now = new Date(),
) {
  const rollingKeys = getRollingSaoPauloDateKeys(now, 7);
  const completedKeys = new Set(
    rows
      .map((row) => getSaoPauloDateKey(row.completed_at))
      .filter((key): key is string => Boolean(key && rollingKeys.has(key))),
  );

  return {
    week_count: completedKeys.size,
    completed_date_keys: [...completedKeys].sort(),
  };
}
