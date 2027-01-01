/** Un même message de la même adresse n'est envoyé qu'une fois par jour (double clic, robot qui insiste). */
import { createHash } from 'crypto';

const DAY = 24 * 60 * 60 * 1000;

export function createDuplicateGuard({ windowMs = DAY, now = Date.now } = {}) {
  const seen = new Map(); // empreinte -> expiration ; jamais le texte lui-même
  const keyOf = ({ email, message }) =>
    createHash('sha256').update(`${email.toLowerCase()}\n${message.toLowerCase().replace(/\s+/g, ' ')}`).digest('hex');
  return {
    /** Vrai si le message est nouveau ; il est alors réservé. */
    reserve(fields) {
      const t = now();
      for (const [k, end] of seen) if (end <= t) seen.delete(k);
      const key = keyOf(fields);
      if (seen.has(key)) return false;
      seen.set(key, t + windowMs);
      return true;
    },
    /** L'envoi a échoué : le visiteur doit pouvoir réessayer. */
    release: (fields) => seen.delete(keyOf(fields)),
  };
}
