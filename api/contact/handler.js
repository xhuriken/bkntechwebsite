/**
 * Formulaire de contact : du contrôle le moins cher au plus cher, puis l'envoi.
 * Les erreurs sont des codes courts ; la page les traduit (contact.errors.*).
 */
import { clientIp } from '../promo/clientIp.js';
import { createRateLimiter, limiterKey } from '../promo/rateLimit.js';
import { createDuplicateGuard } from './duplicates.js';
import { composeMail, sendMail } from './mail.js';
import { createProofChecker } from './proofOfWork.js';
import { checkTurnstile } from './turnstile.js';
import { readFields } from './validate.js';

export function createContactHandler({
  allow = createRateLimiter({ max: 8, windowMs: 60 * 60 * 1000 }),
  proof = createProofChecker(),
  duplicates = createDuplicateGuard(),
  turnstile = checkTurnstile,
  send = sendMail,
} = {}) {
  return async function contact(req, res) {
    const refuse = (status, code) => res.status(status).json({ error: code });
    if (req.method !== 'POST') return refuse(405, 'method_not_allowed');
    const body = req.body || {};
    if (body.bkn_website_bot_trap) return res.status(200).json({ success: true }); // piège : le robot croit avoir réussi
    if (!allow(limiterKey(clientIp(req)))) return refuse(429, 'too_many');

    const { fields, error } = readFields(body);
    if (error) return refuse(400, error);
    if (!proof(body)) return refuse(400, 'robot_check');
    const verdict = await turnstile(body.turnstile_token);
    if (verdict === 'refuse') return refuse(400, 'robot_check');
    if (!duplicates.reserve(fields)) return res.status(200).json({ success: true }); // déjà reçu : rien à renvoyer

    try {
      await send(composeMail(fields, verdict));
      return res.status(200).json({ success: true });
    } catch (err) {
      duplicates.release(fields);
      console.error('Formulaire : envoi impossible :', err.code || err.message); // jamais le contenu du message
      return refuse(500, 'send_failed');
    }
  };
}
