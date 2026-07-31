import { createHmac } from 'node:crypto';
import { getSupabaseAdmin } from './supabaseAdmin.js';

const ROUTE_PATTERN = /^[a-z0-9][a-z0-9:_-]{0,99}$/;
const MAX_IDENTITY_LENGTH = 500;
const MAX_LIMIT = 10_000;
const MAX_WINDOW_SECONDS = 86_400;
const BACKEND_RETRY_SECONDS = 5;

/**
 * A hash has a domain separator and includes the route. Raw user identifiers,
 * bearer tokens and e-mails never reach the rate-limit table.
 */
export function digestRateLimitIdentity(route, identity, secret) {
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('Invalid rate limit hash secret');
  }

  return createHmac('sha256', secret)
    .update(`casa-sao-bento:rate-limit:v1\0${route}\0${identity}`, 'utf8')
    .digest('hex');
}

export function validateRateLimitOptions(options) {
  const route = options?.route;
  const identity = options?.identity;
  const limit = options?.limit;
  const windowSeconds = options?.windowSeconds;
  const failureMode = options?.failureMode ?? 'closed';

  if (
    typeof route !== 'string'
    || !ROUTE_PATTERN.test(route)
    || typeof identity !== 'string'
    || identity.length < 1
    || identity.length > MAX_IDENTITY_LENGTH
    || identity !== identity.trim()
    || !Number.isInteger(limit)
    || limit < 1
    || limit > MAX_LIMIT
    || !Number.isInteger(windowSeconds)
    || windowSeconds < 1
    || windowSeconds > MAX_WINDOW_SECONDS
    || !['closed', 'open'].includes(failureMode)
  ) {
    throw new Error('Invalid rate limit configuration');
  }

  return { route, identity, limit, windowSeconds, failureMode };
}

export function parseRateLimitDecision(
  data,
  expectedLimit,
  expectedWindowSeconds,
) {
  const value = Array.isArray(data) && data.length === 1 ? data[0] : data;
  if (!value || typeof value !== 'object') return null;

  const allowed = value.allowed;
  const limit = value.limit;
  const remaining = value.remaining;
  const resetAfterSeconds = value.reset_after_seconds;
  const windowSeconds = value.window_seconds;

  if (
    typeof allowed !== 'boolean'
    || typeof limit !== 'number'
    || !Number.isInteger(limit)
    || limit !== expectedLimit
    || typeof windowSeconds !== 'number'
    || !Number.isInteger(windowSeconds)
    || windowSeconds !== expectedWindowSeconds
    || typeof remaining !== 'number'
    || !Number.isInteger(remaining)
    || remaining < 0
    || remaining > limit
    || (!allowed && remaining !== 0)
    || typeof resetAfterSeconds !== 'number'
    || !Number.isInteger(resetAfterSeconds)
    || resetAfterSeconds < 0
    || resetAfterSeconds > windowSeconds
  ) {
    return null;
  }

  return {
    allowed,
    limit,
    remaining,
    resetAfterSeconds,
    windowSeconds,
  };
}

function setPolicyHeaders(res, limit, windowSeconds) {
  res.setHeader('RateLimit-Limit', String(limit));
  res.setHeader('RateLimit-Policy', `${limit};w=${windowSeconds}`);
}

function setDecisionHeaders(res, decision) {
  setPolicyHeaders(res, decision.limit, decision.windowSeconds);
  res.setHeader('RateLimit-Remaining', String(decision.remaining));
  res.setHeader('RateLimit-Reset', String(decision.resetAfterSeconds));
}

async function consumeWithSupabase(arguments_) {
  const admin = getSupabaseAdmin();
  return admin.rpc('consume_api_rate_limit', arguments_);
}

/**
 * Distributed fixed-window limiter.
 *
 * The optional dependency is intentionally a fourth argument so production
 * callers cannot accidentally receive it from request data. Tests use it to
 * exercise every failure mode without a network or Supabase instance.
 */
export async function enforceRateLimit(
  _req,
  res,
  options,
  dependencies = {},
) {
  let config;
  try {
    config = validateRateLimitOptions(options);
  } catch {
    console.error('[Rate Limit] Configuração inválida');
    res.setHeader('Retry-After', String(BACKEND_RETRY_SECONDS));
    res.status(503).json({
      success: false,
      error: 'Serviço temporariamente indisponível.',
    });
    return false;
  }

  setPolicyHeaders(res, config.limit, config.windowSeconds);

  const consume = dependencies.consume ?? consumeWithSupabase;
  try {
    const hashSecret =
      dependencies.hashSecret
      ?? process.env.RATE_LIMIT_HASH_SECRET
      ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

    const { data, error } = await consume({
      p_limiter_key: digestRateLimitIdentity(
        config.route,
        config.identity,
        hashSecret,
      ),
      p_route: config.route,
      p_limit: config.limit,
      p_window_seconds: config.windowSeconds,
    });

    if (error) {
      const backendError = new Error('RATE_LIMIT_BACKEND_ERROR');
      backendError.code = error.code || 'unknown';
      throw backendError;
    }

    const decision = parseRateLimitDecision(
      data,
      config.limit,
      config.windowSeconds,
    );
    if (!decision) {
      throw new Error('RATE_LIMIT_INVALID_RESPONSE');
    }

    setDecisionHeaders(res, decision);

    if (!decision.allowed) {
      // A borda pode produzir zero por arredondamento. Um Retry-After mínimo
      // evita loops imediatos de clientes que obedecem ao header.
      res.setHeader(
        'Retry-After',
        String(Math.max(1, decision.resetAfterSeconds)),
      );
      res.status(429).json({
        success: false,
        error: 'Muitas tentativas. Aguarde um pouco e tente novamente.',
      });
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Rate Limit] Falha ao consultar o limitador', {
      route: config.route,
      code:
        error && typeof error === 'object' && 'code' in error
          ? String(error.code)
          : 'unknown',
    });

    // Apenas leituras explicitamente não sensíveis podem preservar
    // disponibilidade quando o backend do limitador está indisponível.
    if (config.failureMode === 'open') {
      return true;
    }

    res.setHeader('Retry-After', String(BACKEND_RETRY_SECONDS));
    res.status(503).json({
      success: false,
      error: 'Serviço temporariamente indisponível.',
    });
    return false;
  }
}
