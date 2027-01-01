import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createContactHandler } from './handler.js';
import { renderHtml } from './mailHtml.js';
import { checkTurnstile } from './turnstile.js';

let n = 0;
function proof(email) {
  const powSalt = `${email}${n++}`;
  for (let powNonce = 0; ; powNonce++) {
    if (createHash('sha256').update(powSalt + powNonce).digest('hex').startsWith('000')) return { powSalt, powNonce };
  }
}
const visitor = { name: 'Léa Martin', email: 'lea@exemple.fr', subject: 'Un site', message: 'Bonjour, je voudrais un site.' };
const filled = (changes) => { const f = { ...visitor, ...changes }; return { ...f, ...proof(String(f.email)), ...changes }; };

function setup(options = {}) {
  const sent = [];
  const handler = createContactHandler({ turnstile: async () => 'ok', send: async (mail) => { sent.push(mail); }, ...options });
  const post = async (body, { ip = '1.2.3.4', method = 'POST' } = {}) => {
    const res = { status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; } };
    await handler({ method, body, headers: { 'x-forwarded-for': `${ip}, 10.0.0.1` } }, res);
    return [res.code, res.data.error ?? 'ok'];
  };
  return { sent, post };
}

test('une vraie demande part, avec le format relu par le programme de tri', async () => {
  const { sent, post } = setup();
  assert.deepEqual(await post(filled()), [200, 'ok']);
  assert.equal(sent[0].subject, '[BKN Tech - Contact] Un site');
  assert.match(sent[0].text, /^Nouveau message de contact BKN Tech :\n\nNom : Léa Martin\nEmail : lea@exemple\.fr\nSujet : Un site\n\nMessage :\nBonjour/);
  assert.equal(sent[0].headers['X-Bkn-Controle'], 'turnstile=ok');
});

test('un robot est arrêté : piège, calcul absent, faux, réutilisé, ou jeton refusé', async () => {
  const { sent, post } = setup();
  assert.deepEqual(await post(filled({ bkn_website_bot_trap: 'x' })), [200, 'ok']); // il croit avoir réussi
  assert.deepEqual(await post(visitor), [400, 'robot_check']);
  assert.deepEqual(await post(filled({ powNonce: 1 })), [400, 'robot_check']);
  assert.equal(sent.length, 0);
  const once = filled();
  await post(once);
  assert.deepEqual(await post({ ...once, message: 'autre' }), [400, 'robot_check']);
  assert.equal(sent.length, 1);
  assert.deepEqual(await setup({ turnstile: async () => 'refuse' }).post(filled()), [400, 'robot_check']);
});

test('champs absents, trop longs, mal typés ou adresse piégée : refusés', async () => {
  const { sent, post } = setup();
  let ip = 1;
  const from = () => ({ ip: `9.9.9.${ip++}` });
  for (const [change, code] of [[{ message: ' ' }, 'missing_fields'], [{ name: { a: 1 } }, 'missing_fields'], [{ message: 'a'.repeat(5001) }, 'too_long'],
    [{ email: 'pas-une-adresse' }, 'invalid_email'], [{ email: 'a@b.fr,c@d.fr' }, 'invalid_email'], [{ email: 'a@b.fr>\r\nBcc:x' }, 'invalid_email']]) {
    assert.deepEqual(await post(filled(change), from()), [400, code], JSON.stringify(change).slice(0, 60));
  }
  assert.deepEqual(await post(undefined, from()), [400, 'missing_fields']);
  assert.deepEqual(await post({}, { method: 'GET' }), [405, 'method_not_allowed']);
  assert.equal(sent.length, 0);
});

test('le même message n’est envoyé qu’une fois, sauf si l’envoi avait échoué', async () => {
  let broken = true;
  const sent = [];
  const { post } = setup({ send: async (m) => { if (broken) throw new Error('panne'); sent.push(m); } });
  assert.deepEqual(await post(filled()), [500, 'send_failed']);
  broken = false;
  assert.deepEqual(await post(filled()), [200, 'ok']);
  assert.deepEqual(await post(filled({ message: 'bonjour,  je voudrais un SITE.' })), [200, 'ok']);
  assert.equal(sent.length, 1);
});

test('huit envois par heure et par connexion', async () => {
  const { post } = setup();
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await post(filled({ message: `m${i}` })))[0]);
  assert.deepEqual(codes, [...Array(8).fill(200), 429]);
  assert.equal((await post(filled({ message: 'x' }), { ip: '5.6.7.8' }))[0], 200);
});

test('aucune balise ni faux champ ne passe dans le mail', async () => {
  assert.doesNotMatch(renderHtml({ ...visitor, name: '<img src=x>', message: '<a href="//x">ici</a>' }), /<img|<a href="\/\/x/);
  const { sent, post } = setup();
  await post(filled({ name: 'Léa\nEmail : faux@x.fr', subject: 'a\r\nBcc: x@y.fr' }));
  assert.match(sent[0].text, /\nNom : Léa Email : faux@x\.fr\nEmail : lea@exemple\.fr\n/);
  assert.doesNotMatch(sent[0].subject, /[\r\n]/);
});

test('Turnstile : actif avec les deux clés ; sa panne ou notre erreur de clé ne bloque personne', async () => {
  const env = { TURNSTILE_SECRET_KEY: 's', TURNSTILE_SITE_KEY: 'k' };
  const answer = (data) => ({ env, fetchImpl: async () => ({ json: async () => data }) });
  assert.equal(await checkTurnstile('', { env: {} }), 'absent');
  assert.equal(await checkTurnstile('', { env: { TURNSTILE_SECRET_KEY: 's' } }), 'absent');
  assert.equal(await checkTurnstile(undefined, { env }), 'refuse');
  assert.equal(await checkTurnstile('x'.repeat(2049), { env }), 'refuse');
  assert.equal(await checkTurnstile('t', answer({ success: true })), 'ok');
  assert.equal(await checkTurnstile('t', answer({ success: false, 'error-codes': ['timeout-or-duplicate'] })), 'refuse');
  assert.equal(await checkTurnstile('t', answer({ success: false, 'error-codes': ['invalid-input-secret'] })), 'injoignable');
  assert.equal(await checkTurnstile('t', { env, fetchImpl: async () => { throw new Error('coupé'); } }), 'injoignable');
});
