/**
 * Effacement des données personnelles des codes promo.
 *  - 12 mois après la fin de l'offre, comme l'annonce la politique de confidentialité (section 7) ;
 *  - tout de suite, si la personne le demande (api/promo/droits.js).
 * On vide l'identité sans supprimer la ligne : les statistiques et l'historique des offres restent justes.
 * Fin de l'offre = date de fin ou, pour une offre archivée, le jour de l'archivage (le plus tôt des deux).
 * Une offre active sans date de fin n'est donc jamais purgée.
 */
export const RETENTION_MONTHS = 12;

const IDENTITY = 'email = NULL, google_sub = NULL, first_name = NULL, last_name = NULL, note = \'\'';
const HAS_IDENTITY = '(email IS NOT NULL OR google_sub IS NOT NULL OR first_name IS NOT NULL OR last_name IS NOT NULL OR note <> \'\')';
const ENDED = `SELECT id FROM promo_campaigns WHERE
  CASE WHEN status = 'archived' THEN MIN(updated_at, COALESCE(ends_at, updated_at)) ELSE ends_at END < ?`;

/** Renvoie le nombre de codes et d'utilisations vidés. */
export function purgeEndedOffers(db, now = Date.now()) {
  const limit = new Date(now);
  limit.setUTCMonth(limit.getUTCMonth() - RETENTION_MONTHS);
  const before = limit.toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const codes = db.prepare(`UPDATE promo_codes SET ${IDENTITY} WHERE campaign_id IN (${ENDED}) AND ${HAS_IDENTITY}`).run(before).changes;
    const uses = db.prepare(`UPDATE promo_redemptions SET reference = '', note = '' WHERE (reference <> '' OR note <> '')
      AND code_id IN (SELECT id FROM promo_codes WHERE campaign_id IN (${ENDED}))`).run(before).changes;
    db.exec('COMMIT');
    return { codes: Number(codes), uses: Number(uses) };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Purge au démarrage, puis chaque jour. Un échec est noté et n'arrête jamais l'API. */
export function schedulePurge(db) {
  const run = () => {
    try {
      const { codes, uses } = purgeEndedOffers(db);
      if (codes + uses > 0) console.log(`[promo] données effacées 12 mois après la fin de l'offre : ${codes} code(s), ${uses} utilisation(s)`);
    } catch (error) {
      console.error(`[promo] effacement impossible : ${error.message}`);
    }
  };
  run();
  setInterval(run, 24 * 60 * 60 * 1000).unref();
}

/** Tout ce que les offres gardent sur une adresse (droit d'accès). */
export const personalData = (db, email) => db.prepare(
  `SELECT c.name AS offre, k.code, k.email, k.google_sub AS compte_google, k.first_name AS prenom, k.last_name AS nom, k.note, k.created_at AS cree_le,
     (SELECT json_group_array(json_object('le', r.used_at, 'reference', r.reference, 'note', r.note)) FROM promo_redemptions r WHERE r.code_id = k.id) AS utilisations
   FROM promo_codes k JOIN promo_campaigns c ON c.id = k.campaign_id WHERE lower(k.email) = lower(?)`,
).all(email).map((row) => ({ ...row, utilisations: JSON.parse(row.utilisations) }));

/** Vide l'identité liée à une adresse (droit à l'effacement). Le code et sa référence de facture restent, sans nom. */
export const erasePerson = (db, email) =>
  Number(db.prepare(`UPDATE promo_codes SET ${IDENTITY} WHERE lower(email) = lower(?)`).run(email).changes);
