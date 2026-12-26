/**
 * Demandes de droits (RGPD) sur les codes promo, en ligne de commande dans le conteneur de l'API.
 * Lancé par `ssh bkn-vps prospection donnees <adresse>` et `prospection effacer <adresse> oui`.
 */
import { promoDbPath, openPromoDb } from './store/openDb.js';
import { erasePerson, personalData } from './rules/retention.js';

const [action, email, agreement] = process.argv.slice(2);
if (!['donnees', 'effacer'].includes(action) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '')) {
  console.error('Usage : node api/promo/droits.js donnees|effacer <adresse> [oui]');
  process.exit(1);
}
const { db } = openPromoDb(promoDbPath());
if (action === 'effacer' && agreement === 'oui') console.log(`Codes promo : ${erasePerson(db, email)} fiche(s) effacée(s).`);
else {
  const found = personalData(db, email);
  console.log(found.length > 0 ? JSON.stringify(found, null, 1) : 'Codes promo : rien sur cette adresse.');
}
db.close();
