/**
 * API Server — Express wrapper pour les handlers contact/, posts.js, upload.js et settings.js
 * Expose les handlers Vercel-style sur le port 3001 pour le VPS Docker.
 */
import express from 'express';
import path from 'path';
import { createContactHandler } from './contact/handler.js';
import postsHandler from './posts.js';
import uploadHandler from './upload.js';
import settingsHandler from './settings.js';
import { createPromoRoutes } from './promo/index.js';
import { createAdminHandler } from './admin/routes.js';
import { createPostsAdminHandler } from './posts/adminRouter.js';

const app = express();
const PORT = process.env.PORT || 3001;

// /promo : corps limité à 2 Ko, AVANT le parseur à 100 Mo ci-dessous (qui sert aux uploads).
// Sans cela, n'importe qui pourrait envoyer des corps énormes à cette route publique.
// Les deux formats (JSON et formulaire) sont bornés : sinon un formulaire passerait par le parseur à 100 Mo.
app.use('/promo', express.json({ limit: '2kb' }), express.urlencoded({ extended: false, limit: '2kb' }));
app.use('/promo', (err, req, res, _next) => {
  res.status(err.status === 413 ? 413 : 400).json({ error: 'Requête invalide.' });
});

// /admin/campaigns : une offre a jusqu'à 2 × 2000 caractères (description, conditions) -> 16 Ko.
// Déclaré AVANT /admin : un corps déjà lu n'est pas relu par le parseur suivant.
app.use('/admin/campaigns', express.json({ limit: '16kb' }));
// /admin/posts : un article a jusqu'à 2 × 20 000 caractères de contenu (fr, en) -> 64 Ko.
app.use('/admin/posts', express.json({ limit: '64kb' }));
// /admin : connexion admin, corps limité à 2 Ko lui aussi.
app.use('/admin', express.json({ limit: '2kb' }), express.urlencoded({ extended: false, limit: '2kb' }));
app.use('/admin', (err, req, res, _next) => {
  res.status(400).json({ error: 'Requête invalide.' });
});

// /contact : formulaire public, 5000 caractères de message au plus (jusqu'à 4 octets chacun) -> 32 Ko.
app.use('/contact', express.json({ limit: '32kb' }), express.urlencoded({ extended: false, limit: '32kb' }));
app.use('/contact', (err, req, res, _next) => {
  res.status(err.status === 413 ? 413 : 400).json({ error: err.status === 413 ? 'too_long' : 'missing_fields' });
});

// Parse JSON and urlencoded body with 100mb limit for large video & media uploads
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Serve static uploaded files directly
app.use('/uploads', express.static(path.resolve(process.cwd(), 'public', 'uploads')));

// Route : /contact (POST, OPTIONS, etc.)
app.all('/contact', createContactHandler());

// Route : /posts (GET, POST, DELETE, OPTIONS, etc.)
app.all('/posts', (req, res) => {
  postsHandler(req, res);
});

// Route : /upload (POST, OPTIONS, etc.)
app.all('/upload', (req, res) => {
  uploadHandler(req, res);
});

// Route : /settings (GET, PATCH, OPTIONS, etc.)
app.all('/settings', (req, res) => {
  settingsHandler(req, res);
});

// Routes publiques : /promo/offers/:slug, /promo/offers/:slug/claim, /promo/codes/:code.
// Le handler a son propre filet (.catch) : une erreur ne peut pas tuer le process.
const { publicRoute: promoHandler, campaignAdminRoute } = createPromoRoutes();
app.use('/promo', promoHandler);

// Route : /admin/campaigns (offres, codes, utilisations ; session admin ou clé API). AVANT /admin.
app.use('/admin/campaigns', campaignAdminRoute);

// Route : /admin/posts (articles du portfolio : lire, modifier ; session admin ou clé API bkc_). AVANT /admin.
app.use('/admin/posts', createPostsAdminHandler());

// Route : /admin/login, /admin/logout, /admin/session (session en cookie HttpOnly).
app.use('/admin', createAdminHandler());

// Health check pour Docker
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`[BKN API] Serveur démarré sur le port ${PORT}`);
});
