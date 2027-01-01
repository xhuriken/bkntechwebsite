/** Envoi du formulaire de contact : le petit calcul anti-robot, puis l'appel au serveur, qui le vérifie. */
async function sha256(text) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Cherche un nombre tel que sha256(sel + nombre) commence par « 000 » (environ 4000 essais, moins d'une seconde). */
export async function solveChallenge(email) {
  const powSalt = `${email}${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
  for (let powNonce = 0; ; powNonce++) {
    if ((await sha256(powSalt + powNonce)).startsWith('000')) return { powSalt, powNonce };
  }
}

/** Lève une erreur dont le message est un code du serveur (voir contact.errors dans les traductions). */
export async function sendContact(payload) {
  let response;
  try {
    response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('offline');
  }
  if (response.ok) return;
  const data = await response.json().catch(() => ({}));
  throw new Error(typeof data.error === 'string' ? data.error : 'send_failed');
}
