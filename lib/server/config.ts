/**
 * config.ts — Fonte única e tipada de variáveis de ambiente.
 * Nunca use process.env diretamente fora deste arquivo.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

function optionalEnv(name: string, fallback: string = ''): string {
  return process.env[name] ?? fallback;
}

export const config = {
  supabase: {
    url: requireEnv('SUPABASE_URL'),
    serviceRoleKey: requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
  },
  integrations: {
    n8nSecret: optionalEnv('N8N_INTEGRATION_SECRET'),
  },
  app: {
    name: 'casa-de-sao-bento-admin-api',
    nodeEnv: optionalEnv('NODE_ENV', 'production'),
  },
} as const;

export type Config = typeof config;
