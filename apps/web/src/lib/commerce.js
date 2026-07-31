const CHECKOUT_BASE = String(
  import.meta.env.VITE_CAKTO_CHECKOUT_URL || '',
).trim();

export const PLAN_PRICE_LABEL = String(
  import.meta.env.VITE_PLAN_PRICE_LABEL || '',
).trim();

/**
 * @param {{
 *   user?: { id?: string, email?: string, name?: string } | null,
 *   profile?: { first_name?: string } | null,
 *   source?: string | null
 * }} [options]
 */
export function buildCheckoutUrl({ user, profile, source } = {}) {
  if (!CHECKOUT_BASE) return '';

  try {
    const url = new URL(CHECKOUT_BASE);
    if (user?.id) url.searchParams.set('sck', user.id);
    if (user?.email) url.searchParams.set('email', user.email);

    const name = profile?.first_name || user?.name || '';
    if (name) url.searchParams.set('name', name);
    if (source) url.searchParams.set('utm_content', source);

    return url.toString();
  } catch {
    return '';
  }
}

export function describePlanPrice(
  fallback = 'As condições e o valor vigente são apresentados antes da contratação.',
) {
  return PLAN_PRICE_LABEL
    ? `${PLAN_PRICE_LABEL}, conforme as condições apresentadas antes da contratação.`
    : fallback;
}
