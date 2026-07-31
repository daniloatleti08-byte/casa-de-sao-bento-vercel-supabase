export const EDITORIAL_STATUS_OPTIONS = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'doctrinal_review', label: 'Revisão doutrinal' },
  { value: 'text_review', label: 'Revisão textual' },
  { value: 'rights_review', label: 'Revisão de direitos' },
  { value: 'approved', label: 'Aprovado para publicação' },
];

export const RIGHTS_STATUS_OPTIONS = [
  { value: 'unverified', label: 'Não verificado' },
  { value: 'original', label: 'Obra original' },
  { value: 'public_domain', label: 'Domínio público' },
  { value: 'licensed', label: 'Licenciado' },
  { value: 'permission_granted', label: 'Permissão concedida' },
  { value: 'not_applicable', label: 'Não aplicável' },
];

const STATUS_LABELS = {
  ...Object.fromEntries(
    EDITORIAL_STATUS_OPTIONS.map((option) => [option.value, option.label]),
  ),
  scheduled: 'Agendado',
  published: 'Publicado',
  archived: 'Arquivado',
};

export function editorialStatusLabel(status) {
  return STATUS_LABELS[status] || 'Rascunho';
}

export function editorialReadinessIssues(data = {}) {
  const issues = [];
  if (data.editorial_status !== 'approved') {
    issues.push('marcar o estado editorial como aprovado');
  }
  if (!data.author_name?.trim()) issues.push('informar autoria');
  if (!data.source_reference?.trim()) issues.push('informar fonte');
  if (!data.reviewer_name?.trim() || !data.reviewed_at) {
    issues.push('registrar responsável e data da revisão');
  }
  if (!data.rights_status || data.rights_status === 'unverified') {
    issues.push('confirmar a situação dos direitos');
  }
  if (data.rights_status === 'licensed' && !data.license_name?.trim()) {
    issues.push('informar a licença');
  }
  return issues;
}

export function isEditoriallyPublished(data = {}) {
  return (
    ['scheduled', 'published'].includes(data.editorial_status)
    && !!data.published_at
    && !data.archived_at
  );
}

export function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function toIsoDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function parseTags(value = '') {
  return [
    ...new Set(
      value
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}
