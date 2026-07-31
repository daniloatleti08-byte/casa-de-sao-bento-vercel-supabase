// Motor de personalização baseado em regras.
// Camada preparada para futura integração com IA (ver generateRoutine).
import { PRAYERS, ROUTINE_TEMPLATES, STRUCTURAL_STEPS, COMFORT_WORDS } from '@/data/content';

const FEELING_TO_SITUATION = {
  'Ansioso ou preocupado': 'preocupado',
  'Com medo': 'medo',
  'Desanimado': 'desanimado',
  'Triste': 'triste',
  'Agradecido': 'agradecido',
  'Confuso': 'confuso',
};

function pickComfortWord(seed) {
  const idx = Math.abs(hash(seed)) % COMFORT_WORDS.length;
  return COMFORT_WORDS[idx];
}

function hash(str) {
  let h = 0;
  for (let i = 0; i < String(str).length; i++) h = (h << 5) - h + str.charCodeAt(i);
  return h;
}

function currentMomentLabel() {
  const h = new Date().getHours();
  if (h < 12) return 'Ao acordar';
  if (h < 18) return 'Durante a manhã';
  return 'Antes de dormir';
}

// Escolhe o melhor template evitando o do dia anterior.
export function selectTemplate(profile, lastTemplateId) {
  const feeling = profile?.feeling;
  const goals = profile?.goals || [];
  const moment = currentMomentLabel();

  const scored = ROUTINE_TEMPLATES.map((t) => {
    let score = 0;
    if (t.feelings?.includes(feeling)) score += 5;
    if (t.goals?.some((g) => goals.includes(g))) score += 3;
    if (t.moment && t.moment === moment) score += 2;
    if (t.id === lastTemplateId) score -= 4; // evita repetir
    return { t, score };
  }).sort((a, b) => b.score - a.score);

  return scored[0]?.t || ROUTINE_TEMPLATES[0];
}

export function buildStep(stepId) {
  if (STRUCTURAL_STEPS[stepId]) {
    return { id: stepId, structural: true, ...STRUCTURAL_STEPS[stepId] };
  }
  const p = PRAYERS.find((x) => x.id === stepId);
  if (!p) return null;
  return { id: p.id, title: p.title, guidance: 'Leia com calma, sem pressa.', body: p.body, minutes: p.minutes, category: p.category, premium: p.premium };
}

// Gera a rotina do dia. Preparado para no futuro delegar a uma IA.
/**
 * @param {Record<string, any>} profile
 * @param {{ lastTemplateId?: string, extraIntention?: string }} [options]
 */
export function generateRoutine(profile, options = {}) {
  const { lastTemplateId, extraIntention } = options;
  const template = selectTemplate(profile, lastTemplateId);
  let stepIds = [...template.stepIds];

  // Ajuste por tempo disponível
  const duration = profile?.duration || 5;
  if (duration <= 3 && stepIds.length > 3) {
    stepIds = stepIds.filter((s, i) => i < 3);
  }

  const steps = stepIds.map(buildStep).filter(Boolean);
  const totalMinutes = steps.reduce((sum, s) => sum + (s.minutes || 1), 0);
  const comfort = pickComfortWord((profile?.feeling || '') + new Date().toDateString());

  return {
    templateId: template.id,
    theme: template.name,
    comfort,
    steps,
    totalMinutes,
    stepCount: steps.length,
    extraIntention: extraIntention || null,
  };
}

// Detecção simples de situação sensível (acolhimento, não diagnóstico).
const SENSITIVE_TERMS = ['suicíd', 'me matar', 'morrer', 'acabar com tudo', 'me machucar', 'violência', 'apanhar', 'sem saída', 'não aguento mais viver'];
export function detectSensitive(text) {
  if (!text) return false;
  const t = text.toLowerCase();
  return SENSITIVE_TERMS.some((term) => t.includes(term));
}

export const FEELINGS = [
  'Em paz', 'Agradecido', 'Ansioso ou preocupado', 'Desanimado', 'Com medo',
  'Triste', 'Confuso', 'Esperançoso', 'Sobrecarregado', 'Prefiro não responder',
];

export const AFTER_FEELINGS = [
  'Mais tranquilo', 'Agradecido', 'Fortalecido', 'Ainda preocupado', 'Preciso de outra oração', 'Prefiro não responder',
];

export { FEELING_TO_SITUATION, currentMomentLabel };
