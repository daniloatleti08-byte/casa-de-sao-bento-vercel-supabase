export const EDITORIAL_STATUSES = [
  'draft',
  'doctrinal_review',
  'text_review',
  'rights_review',
  'approved',
  'scheduled',
  'published',
  'archived',
] as const;

export const RIGHTS_STATUSES = [
  'unverified',
  'original',
  'public_domain',
  'licensed',
  'permission_granted',
  'not_applicable',
] as const;

export type EditorialStatus = (typeof EDITORIAL_STATUSES)[number];

export type EditorialGovernance = {
  author_name?: string | null;
  source_reference?: string | null;
  rights_status?: string | null;
  rights_holder?: string | null;
  license_name?: string | null;
  reviewer_name?: string | null;
  reviewed_at?: string | null;
  editorial_status?: string | null;
};

export function editorialReadinessIssues(
  record: EditorialGovernance,
): string[] {
  const issues: string[] = [];

  if (record.editorial_status !== 'approved') {
    issues.push('editorial_status');
  }
  if (!record.author_name?.trim()) {
    issues.push('author_name');
  }
  if (!record.source_reference?.trim()) {
    issues.push('source_reference');
  }
  if (!record.reviewer_name?.trim() || !record.reviewed_at) {
    issues.push('review');
  }
  if (!record.rights_status || record.rights_status === 'unverified') {
    issues.push('rights_status');
  }
  if (record.rights_status === 'licensed' && !record.license_name?.trim()) {
    issues.push('license_name');
  }

  return issues;
}

export function isEditoriallyPublished(record: {
  editorial_status?: string | null;
}): boolean {
  return (
    record.editorial_status === 'scheduled'
    || record.editorial_status === 'published'
  );
}

export function publicationEditorialStatus(
  publishedAt: string,
  now: Date = new Date(),
): EditorialStatus {
  return Date.parse(publishedAt) > now.getTime() ? 'scheduled' : 'published';
}
