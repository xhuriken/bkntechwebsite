/** Lecture et contrôle des champs du formulaire. Rien de ce que le visiteur envoie n'est cru sur parole. */
export const LIMITS = { name: 100, email: 254, subject: 200, message: 5000 };
const EMAIL = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]+$/;

const oneLine = (value) => value.replace(/\s+/g, ' ').trim();

/** Renvoie { fields } ou { error } (code traduit par la page). */
export function readFields(body) {
  const raw = {};
  for (const key of Object.keys(LIMITS)) {
    const value = body?.[key];
    if (typeof value !== 'string' || !value.trim()) return { error: 'missing_fields' };
    if (value.length > LIMITS[key]) return { error: 'too_long' };
    raw[key] = value;
  }
  // Nom et sujet sur une seule ligne : sinon un visiteur pourrait fabriquer de faux champs dans le mail.
  const fields = { name: oneLine(raw.name), email: raw.email.trim(), subject: oneLine(raw.subject), message: raw.message.trim() };
  return EMAIL.test(fields.email) ? { fields } : { error: 'invalid_email' };
}
