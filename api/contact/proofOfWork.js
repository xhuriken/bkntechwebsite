/**
 * Vérifie le petit calcul fait par le navigateur (voir ContactForm) : sha256(sel + nonce) commence par « 000 ».
 * Le sel commence par l'adresse du visiteur et ne sert qu'une fois : un même calcul ne peut pas servir à 1000 envois.
 */
import { createHash } from 'crypto';

const PREFIX = '000';

export function createProofChecker({ keep = 10000 } = {}) {
  const used = new Set();
  return function check({ email, powSalt, powNonce }) {
    if (typeof powSalt !== 'string' || powSalt.length > 400 || !Number.isSafeInteger(powNonce)) return false;
    if (typeof email !== 'string' || !powSalt.startsWith(email) || used.has(powSalt)) return false;
    if (!createHash('sha256').update(powSalt + powNonce).digest('hex').startsWith(PREFIX)) return false;
    used.add(powSalt);
    if (used.size > keep) used.delete(used.values().next().value); // le plus ancien
    return true;
  };
}
