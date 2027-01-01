/**
 * Contrôle anti-robot de Cloudflare (Turnstile). Actif seulement si les DEUX clés sont posées :
 * avec la clé secrète seule, la page n'aurait pas de jeton à donner et tout le monde serait bloqué.
 * Renvoie 'absent' (pas configuré), 'ok', 'refuse' ou 'injoignable' (panne chez Cloudflare : on laisse passer).
 */
const URL_VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const OUR_FAULT = ['missing-input-secret', 'invalid-input-secret', 'bad-request', 'internal-error'];

export async function checkTurnstile(token, { env = process.env, fetchImpl = fetch } = {}) {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret || !env.TURNSTILE_SITE_KEY) return 'absent';
  if (typeof token !== 'string' || !token || token.length > 2048) return 'refuse';
  try {
    const response = await fetchImpl(URL_VERIFY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token }), // l'adresse IP du visiteur n'est pas transmise par nous
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json();
    if (data.success === true) return 'ok';
    const codes = data['error-codes'] || [];
    if (!codes.some((c) => OUR_FAULT.includes(c))) return 'refuse';
    console.error('Turnstile :', codes.join(', ')); // clé fausse ou panne : un vrai client ne doit pas payer pour ça
    return 'injoignable';
  } catch (err) {
    console.error('Turnstile injoignable :', err.name);
    return 'injoignable';
  }
}
