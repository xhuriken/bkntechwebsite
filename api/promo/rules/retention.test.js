/** Effacement 12 mois après la fin de l'offre, accès et effacement sur demande. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openPromoDb } from '../store/openDb.js';
import { updateCampaign, getCampaign } from '../admin/campaigns.js';
import { erasePerson, personalData, purgeEndedOffers } from './retention.js';

const END = '2027-01-31T00:00:00.000Z';
const at = (iso) => Date.parse(iso);
const file = () => path.join(mkdtempSync(path.join(tmpdir(), 'promo-')), 'p.sqlite');

function base({ status = 'active', ends_at = null, updated_at = '2026-11-16T10:00:00.000Z' } = {}, dbFile = ':memory:') {
  const { db } = openPromoDb(dbFile);
  db.prepare(`INSERT INTO promo_campaigns (id, slug, name, status, mode, discount_type, discount_value, ends_at, created_at, updated_at)
    VALUES (1, 'offre-un', 'Offre', ?, 'claim', 'percent', 50, ?, '2026-11-16T10:00:00.000Z', ?)`).run(status, ends_at, updated_at);
  db.prepare(`INSERT INTO promo_codes (id, campaign_id, code, email, google_sub, first_name, last_name, source, note, created_at)
    VALUES (1, 1, 'X-1', 'Lea@exemple.fr', 'sub-1', 'Léa', 'Test', 'claim', 'note', '2026-11-20T10:00:00.000Z')`).run();
  db.prepare("INSERT INTO promo_redemptions (code_id, used_at, reference, note) VALUES (1, '2026-12-01T10:00:00.000Z', 'F-12', 'n')").run();
  return db;
}
const dump = (db) => JSON.stringify([db.prepare('SELECT * FROM promo_codes').all(), db.prepare('SELECT * FROM promo_redemptions').all()]);

test('offre finie : rien avant 12 mois, identité effacée après, ligne et date gardées', () => {
  const db = base({ ends_at: END });
  assert.deepEqual(purgeEndedOffers(db, at('2028-01-30T00:00:00Z')), { codes: 0, uses: 0 });
  assert.match(dump(db), /Lea@exemple/);
  assert.deepEqual(purgeEndedOffers(db, at('2028-02-01T00:00:00Z')), { codes: 1, uses: 1 });
  assert.doesNotMatch(dump(db), /Lea@|sub-1|Léa|Test|F-12/);
  assert.match(dump(db), /X-1.*2026-12-01/);
  assert.deepEqual(purgeEndedOffers(db, at('2028-02-02T00:00:00Z')), { codes: 0, uses: 0 }); // déjà fait
});

test('offre active ou en pause sans date de fin : jamais purgée', () => {
  for (const status of ['active', 'paused', 'draft']) assert.equal(purgeEndedOffers(base({ status }), at('2040-01-01T00:00:00Z')).codes, 0);
});

test('offre archivée : 12 mois après l’archivage, même modifiée ensuite', () => {
  const db = base({ status: 'archived', updated_at: END });
  const row = { ...db.prepare('SELECT * FROM promo_campaigns').get(), name: 'Nouveau nom' };
  assert.equal(updateCampaign(db, 1, row, '2027-12-01T00:00:00.000Z').status, 'updated');
  assert.equal(getCampaign(db, 1).name, 'Nouveau nom');
  assert.equal(purgeEndedOffers(db, at('2028-01-30T00:00:00Z')).codes, 0);
  assert.equal(purgeEndedOffers(db, at('2028-02-01T00:00:00Z')).codes, 1);
});

test('sur demande : voir puis effacer, sans tenir compte des majuscules', () => {
  const db = base();
  const [seen] = personalData(db, 'lea@exemple.fr');
  assert.equal(seen.prenom, 'Léa');
  assert.equal(seen.utilisations[0].reference, 'F-12');
  assert.equal(erasePerson(db, 'autre@exemple.fr'), 0);
  assert.equal(erasePerson(db, 'lea@exemple.fr'), 1);
  assert.deepEqual(personalData(db, 'lea@exemple.fr'), []);
});

test('commande : rien n’est effacé sans « oui »', () => {
  const dbFile = file();
  base({}, dbFile).close();
  const run = (...args) => execFileSync(process.execPath, ['--no-warnings', 'api/promo/droits.js', ...args],
    { env: { ...process.env, PROMO_DB_PATH: dbFile }, encoding: 'utf8', stdio: 'pipe' });
  assert.match(run('effacer', 'lea@exemple.fr'), /sub-1/);
  assert.match(run('effacer', 'lea@exemple.fr', 'oui'), /1 fiche/);
  assert.match(run('donnees', 'lea@exemple.fr'), /rien sur cette adresse/);
  assert.throws(() => run('effacer', 'pas-une-adresse', 'oui'));
});
