/**
 * Este atalho foi desativado deliberadamente.
 *
 * Caminhos devem ser criados no painel administrativo e só podem ser
 * publicados depois dos gates de autoria, fonte, direitos e revisão humana.
 * O único seed automatizado permitido é `supabase/seed.sql`, que permanece
 * local, não devocional e em estado `draft`.
 */
throw new Error(
  'Seed editorial automático desativado. Use o painel admin e o fluxo de revisão.',
);
