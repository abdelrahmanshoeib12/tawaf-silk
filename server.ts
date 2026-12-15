import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { db, initDatabase, getPublicSettings, getAllSettingsAdmin } from './server/db.ts';
import {
  AuthedRequest,
  buildTotpProvisioning,
  checkRateLimit,
  clearRateLimit,
  generateBase32Secret,
  getAdminProfile,
  hashPassword,
  isEnvAdminConfigured,
  recordFailedAttempt,
  requireAdmin,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  verifyTotp
} from './server/auth.ts';
import { runMonitoringCycle } from './server/monitoring.ts';
import { sendAdminNotificationEmail } from './server/email.ts';

initDatabase();

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '6mb' }));

// Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Secure Uploads Directory & Multer Configuration
const UPLOADS_DIR = path.resolve(process.cwd(), 'public/uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg';
      cb(null, `${crypto.randomUUID()}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error('Only JPEG, PNG, and WebP images up to 5MB are allowed.'));
      return;
    }
    cb(null, true);
  }
});

// Static public assets (verified destination photos + admin uploads)
app.use('/images', express.static(path.resolve(process.cwd(), 'public/images'), { maxAge: '7d' }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));
app.use('/favicon.svg', express.static(path.resolve(process.cwd(), 'public/favicon.svg')));

function sanitizeSafeUrl(val: unknown): string | null {
  if (typeof val !== 'string' || !val.trim()) return null;
  const trimmed = val.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
  } catch {
    return null;
  }
  return null;
}

// Helper to hydrate full destination object
function hydrateDestinations(whereClause = "d.status = 'published'", params: any[] = []) {
  const rows = db.prepare(`
    SELECT d.*,
      g.slug as gov_slug, g.name_ar as gov_name_ar, g.name_en as gov_name_en, g.region_ar as gov_region_ar, g.region_en as gov_region_en,
      c.slug as cat_slug, c.name_ar as cat_name_ar, c.name_en as cat_name_en
    FROM destinations d
    JOIN governorates g ON g.id = d.governorate_id
    JOIN destination_categories c ON c.id = d.category_id
    WHERE ${whereClause}
    ORDER BY d.is_featured DESC, d.featured_order ASC, d.display_order ASC
  `).all(...params) as any[];

  const transRows = db.prepare('SELECT * FROM destination_translations').all() as any[];
  const imgRows = db.prepare('SELECT * FROM destination_images ORDER BY is_cover DESC, sort_order ASC').all() as any[];
  const srcRows = db.prepare("SELECT * FROM content_sources WHERE entity_type = 'destination'").all() as any[];
  const expLinks = db.prepare(`
    SELECT de.destination_id, e.id, e.slug, e.name_ar, e.name_en
    FROM destination_experiences de
    JOIN experiences e ON e.id = de.experience_id
  `).all() as any[];

  const transMap = new Map<string, Record<string, any>>();
  for (const t of transRows) {
    if (!transMap.has(t.destination_id)) transMap.set(t.destination_id, {});
    transMap.get(t.destination_id)![t.lang] = {
      ...t,
      price_details: (() => { try { return JSON.parse(t.price_details_json || '[]'); } catch { return []; } })()
    };
  }

  const imgMap = new Map<string, any[]>();
  for (const im of imgRows) {
    if (!imgMap.has(im.destination_id)) imgMap.set(im.destination_id, []);
    imgMap.get(im.destination_id)!.push({ ...im, is_cover: Boolean(im.is_cover) });
  }

  const srcMap = new Map<string, any[]>();
  for (const s of srcRows) {
    if (!srcMap.has(s.entity_id)) srcMap.set(s.entity_id, []);
    srcMap.get(s.entity_id)!.push(s);
  }

  const expMap = new Map<string, any[]>();
  for (const ex of expLinks) {
    if (!expMap.has(ex.destination_id)) expMap.set(ex.destination_id, []);
    expMap.get(ex.destination_id)!.push({ id: ex.id, slug: ex.slug, name_ar: ex.name_ar, name_en: ex.name_en });
  }

  return rows.map((d) => ({
    ...d,
    price_verified: Boolean(d.price_verified),
    coordinates_verified: Boolean(d.coordinates_verified),
    is_featured: Boolean(d.is_featured),
    translations: transMap.get(d.id) || {},
    images: imgMap.get(d.id) || [],
    sources: srcMap.get(d.id) || [],
    experiences: expMap.get(d.id) || []
  }));
}

function hydrateArticles(whereClause = "a.status = 'published'", params: any[] = []) {
  const rows = db.prepare(`
    SELECT a.*, c.slug as cat_slug, c.name_ar as cat_name_ar, c.name_en as cat_name_en
    FROM articles a
    JOIN article_categories c ON c.id = a.category_id
    WHERE ${whereClause}
    ORDER BY COALESCE(a.published_at, a.created_at) DESC
  `).all(...params) as any[];

  const transRows = db.prepare('SELECT * FROM article_translations').all() as any[];
  const srcRows = db.prepare("SELECT * FROM content_sources WHERE entity_type = 'article'").all() as any[];

  const transMap = new Map<string, Record<string, any>>();
  for (const t of transRows) {
    if (!transMap.has(t.article_id)) transMap.set(t.article_id, {});
    transMap.get(t.article_id)![t.lang] = t;
  }

  const srcMap = new Map<string, any[]>();
  for (const s of srcRows) {
    if (!srcMap.has(s.entity_id)) srcMap.set(s.entity_id, []);
    srcMap.get(s.entity_id)!.push(s);
  }

  return rows.map((a) => ({
    ...a,
    translations: transMap.get(a.id) || {},
    sources: srcMap.get(a.id) || []
  }));
}

// ==========================================
// PUBLIC DISCOVERY APIs
// ==========================================
app.get('/api/public/bootstrap', (_req, res) => {
  const settings = getPublicSettings();
  const governorates = db.prepare(`
    SELECT g.*,
      (SELECT COUNT(*) FROM destinations d WHERE d.governorate_id = g.id AND d.status = 'published') as destination_count
    FROM governorates g
    ORDER BY g.name_ar ASC
  `).all();
  const categories = db.prepare('SELECT * FROM destination_categories ORDER BY sort_order ASC').all();
  const articleCategories = db.prepare('SELECT * FROM article_categories ORDER BY sort_order ASC').all();
  const experiences = db.prepare('SELECT * FROM experiences ORDER BY sort_order ASC').all();
  const tripRecommendations = db.prepare('SELECT * FROM trip_recommendations WHERE is_published = 1 ORDER BY sort_order ASC').all().map((t: any) => ({
    ...t,
    highlights_ar: JSON.parse(t.highlights_ar || '[]'),
    highlights_en: JSON.parse(t.highlights_en || '[]'),
    destination_slugs: JSON.parse(t.destination_slugs || '[]')
  }));

  const featuredDestinations = hydrateDestinations("d.status = 'published' AND d.is_featured = 1").slice(0, 8);
  const latestArticles = hydrateArticles("a.status = 'published'").slice(0, 4);

  const verifiedPriceCount = (db.prepare("SELECT COUNT(*) as c FROM destinations WHERE status = 'published' AND price_verified = 1").get() as { c: number }).c;

  // Latest published item for dismissible in-website "New" notification
  const newestDest = db.prepare(`
    SELECT d.slug, d.last_verified_at, d.created_at, dt_ar.name as name_ar, dt_en.name as name_en
    FROM destinations d
    JOIN destination_translations dt_ar ON dt_ar.destination_id = d.id AND dt_ar.lang = 'ar'
    JOIN destination_translations dt_en ON dt_en.destination_id = d.id AND dt_en.lang = 'en'
    WHERE d.status = 'published'
    ORDER BY d.created_at DESC LIMIT 1
  `).get();

  res.json({
    settings,
    governorates,
    categories,
    articleCategories,
    experiences,
    tripRecommendations,
    featuredDestinations,
    latestArticles,
    verifiedPriceCount,
    newestReleaseItem: newestDest || null
  });
});

app.get('/api/public/destinations', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const gov = typeof req.query.gov === 'string' ? req.query.gov.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const experience = typeof req.query.experience === 'string' ? req.query.experience.trim() : '';
  const env = typeof req.query.env === 'string' ? req.query.env.trim() : '';
  const cost = typeof req.query.cost === 'string' ? req.query.cost.trim() : '';

  let items = hydrateDestinations("d.status = 'published'");

  if (gov) items = items.filter((d) => d.gov_slug === gov);
  if (category) items = items.filter((d) => d.cat_slug === category);
  if (env) items = items.filter((d) => d.environment_type === env);
  if (cost) items = items.filter((d) => d.price_verified && d.cost_tier === cost);
  if (experience) items = items.filter((d) => d.experiences.some((e: any) => e.slug === experience));
  if (q) {
    items = items.filter((d) => {
      const ar = d.translations.ar || {};
      const en = d.translations.en || {};
      const haystack = [
        ar.name, ar.location_label, ar.short_intro,
        en.name, en.location_label, en.short_intro,
        d.gov_name_ar, d.gov_name_en, d.cat_name_ar, d.cat_name_en,
        ...d.experiences.map((e: any) => `${e.name_ar} ${e.name_en}`)
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }

  res.json({ destinations: items, total: items.length });
});

app.get('/api/public/destinations/:slug', (req, res) => {
  const items = hydrateDestinations("d.status = 'published' AND d.slug = ?", [req.params.slug]);
  if (!items.length) {
    res.status(404).json({ error: 'Destination not found' });
    return;
  }
  const dest = items[0];
  const related = hydrateDestinations("d.status = 'published' AND d.slug != ? AND (d.governorate_id = ? OR d.category_id = ?)", [
    dest.slug, dest.governorate_id, dest.category_id
  ]).slice(0, 3);
  res.json({ destination: dest, related });
});

app.get('/api/public/experiences', (_req, res) => {
  const experiences = db.prepare('SELECT * FROM experiences ORDER BY sort_order ASC').all() as any[];
  const allPublished = hydrateDestinations("d.status = 'published'");
  const mapped = experiences.map((exp) => ({
    ...exp,
    destinations: allPublished.filter((d) => d.experiences.some((e: any) => e.id === exp.id))
  }));
  res.json({ experiences: mapped });
});

app.get('/api/public/articles', (req, res) => {
  const cat = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  let items = hydrateArticles("a.status = 'published'");
  if (cat) items = items.filter((a) => a.cat_slug === cat);
  res.json({ articles: items, total: items.length });
});

app.get('/api/public/articles/:slug', (req, res) => {
  const items = hydrateArticles("a.status = 'published' AND a.slug = ?", [req.params.slug]);
  if (!items.length) {
    res.status(404).json({ error: 'Article not found' });
    return;
  }
  const article = items[0];
  const related = hydrateArticles("a.status = 'published' AND a.slug != ?", [article.slug]).slice(0, 3);
  res.json({ article, related });
});

// ==========================================
// SEO: SITEMAP.XML & ROBOTS.TXT
// ==========================================
app.get('/robots.txt', (req, res) => {
  const settings = getPublicSettings();
  const releaseMode = settings.release_mode || 'beta';
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  res.type('text/plain; charset=utf-8');
  if (releaseMode === 'beta') {
    res.send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n# Site currently in Public Beta\nSitemap: ${baseUrl}/sitemap.xml\n`);
  } else {
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  }
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const dests = db.prepare("SELECT slug, updated_at FROM destinations WHERE status = 'published'").all() as any[];
  const arts = db.prepare("SELECT slug, updated_at FROM articles WHERE status = 'published'").all() as any[];

  const staticPaths = ['/', '/destinations', '/experiences', '/blog', '/about', '/contact', '/privacy', '/terms'];
  const urls = [
    ...staticPaths.map((p) => ({ loc: `${baseUrl}${p}`, lastmod: '2026-12-14' })),
    ...dests.map((d) => ({ loc: `${baseUrl}/destinations/${encodeURIComponent(d.slug)}`, lastmod: (d.updated_at || '2026-12-14').slice(0, 10) })),
    ...arts.map((a) => ({ loc: `${baseUrl}/blog/${encodeURIComponent(a.slug)}`, lastmod: (a.updated_at || '2026-12-14').slice(0, 10) }))
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml; charset=utf-8').send(xml);
});

// ==========================================
// ADMIN AUTHENTICATION & 2FA (TOTP)
// ==========================================
app.get('/api/admin/auth/status', (req, res) => {
  const profile = getAdminProfile();
  const envConfigured = isEnvAdminConfigured();
  const needsSetup = !envConfigured && !profile;

  let authenticated = false;
  let mfaPending = false;
  let adminEmail = profile?.email || process.env.ADMIN_EMAIL || '';
  let mfaEnabled = Boolean(profile?.mfa_enabled);

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const payload = verifySessionToken(authHeader.slice(7).trim());
    if (payload) {
      if (payload.mfaVerified) authenticated = true;
      else mfaPending = true;
      adminEmail = payload.email;
    }
  }

  res.json({
    needsSetup,
    envConfigured,
    authenticated,
    mfaPending,
    mfaEnabled,
    adminEmail: authenticated ? adminEmail : undefined
  });
});

// First-Run Admin Claim (only allowed when ADMIN_PASSWORD env is unset AND no admin exists yet)
app.post('/api/admin/auth/claim', (req, res) => {
  if (isEnvAdminConfigured() || getAdminProfile()) {
    res.status(403).json({ error: 'Administrator account is already claimed or configured via environment.' });
    return;
  }
  const { email, password, displayName } = req.body || {};
  if (typeof email !== 'string' || !email.includes('@') || typeof password !== 'string' || password.length < 10) {
    res.status(400).json({ error: 'Valid email and password (minimum 10 characters) are required.' });
    return;
  }
  const id = crypto.randomUUID();
  const hash = hashPassword(password);
  db.prepare(`
    INSERT INTO admin_profiles (id, email, password_hash, display_name, mfa_enabled)
    VALUES (?, ?, ?, ?, 0)
  `).run(id, email.trim().toLowerCase(), hash, typeof displayName === 'string' && displayName.trim() ? displayName.trim() : 'Abdelrahman Shoaib');

  const token = signSessionToken({ sub: id, email: email.trim().toLowerCase(), mfaVerified: true });
  res.json({ token, email: email.trim().toLowerCase(), mfaEnabled: false });
});

app.post('/api/admin/auth/login', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds || 900));
    res.status(429).json({ error: 'Too many login attempts. Please wait before trying again.', retryAfterSeconds: rate.retryAfterSeconds });
    return;
  }

  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const profile = getAdminProfile();
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

  let valid = false;
  let adminId = profile?.id || 'env-admin';
  let adminEmail = profile?.email || envEmail;
  let mfaEnabled = Boolean(profile?.mfa_enabled);

  if (envPass) {
    const emailMatch = !envEmail || email.trim().toLowerCase() === envEmail;
    const passBuf = Buffer.from(password);
    const envBuf = Buffer.from(envPass);
    valid = emailMatch && passBuf.length === envBuf.length && crypto.timingSafeEqual(passBuf, envBuf);
    if (valid && !profile) {
      // Ensure admin_profiles row exists for MFA state
      adminId = crypto.randomUUID();
      adminEmail = email.trim().toLowerCase();
      db.prepare('INSERT OR IGNORE INTO admin_profiles (id, email, password_hash, display_name, mfa_enabled) VALUES (?, ?, ?, ?, 0)')
        .run(adminId, adminEmail, hashPassword(envPass), 'Abdelrahman Shoaib');
    }
  } else if (profile) {
    valid = email.trim().toLowerCase() === profile.email.toLowerCase() && verifyPassword(password, profile.password_hash);
  }

  if (!valid) {
    recordFailedAttempt(clientIp);
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }

  clearRateLimit(clientIp);

  if (mfaEnabled && profile?.totp_secret) {
    const pendingToken = signSessionToken({ sub: adminId, email: adminEmail, mfaVerified: false }, 1000 * 60 * 10);
    res.json({ mfaRequired: true, pendingToken });
    return;
  }

  const token = signSessionToken({ sub: adminId, email: adminEmail, mfaVerified: true });
  res.json({ token, email: adminEmail, mfaEnabled: false });
});

app.post('/api/admin/auth/verify-mfa', (req, res) => {
  const clientIp = `mfa:${req.ip || 'unknown'}`;
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    res.status(429).json({ error: 'Too many MFA verification attempts. Please wait.', retryAfterSeconds: rate.retryAfterSeconds });
    return;
  }

  const { pendingToken, code } = req.body || {};
  if (typeof pendingToken !== 'string' || typeof code !== 'string') {
    res.status(400).json({ error: 'Verification token and code are required.' });
    return;
  }
  const payload = verifySessionToken(pendingToken);
  if (!payload) {
    res.status(401).json({ error: 'Verification session expired. Please sign in again.' });
    return;
  }

  const profile = getAdminProfile();
  if (!profile || !profile.totp_secret) {
    res.status(400).json({ error: 'MFA is not configured on this account.' });
    return;
  }

  let verified = verifyTotp(profile.totp_secret, code);

  // Also check single-use recovery codes
  if (!verified && code.trim().length >= 8) {
    const recoveryHashes: string[] = JSON.parse(profile.recovery_codes_json || '[]');
    const matchIdx = recoveryHashes.findIndex((h) => verifyPassword(code.trim().toUpperCase(), h));
    if (matchIdx !== -1) {
      verified = true;
      recoveryHashes.splice(matchIdx, 1);
      db.prepare('UPDATE admin_profiles SET recovery_codes_json = ? WHERE id = ?').run(JSON.stringify(recoveryHashes), profile.id);
    }
  }

  if (!verified) {
    recordFailedAttempt(clientIp);
    res.status(401).json({ error: 'Invalid 2FA code or recovery code.' });
    return;
  }

  clearRateLimit(clientIp);
  const token = signSessionToken({ sub: payload.sub, email: payload.email, mfaVerified: true });
  res.json({ token, email: payload.email, mfaEnabled: true });
});

// Enroll TOTP MFA
app.post('/api/admin/auth/mfa/setup', requireAdmin, async (req: AuthedRequest, res) => {
  const profile = getAdminProfile();
  if (!profile) {
    res.status(400).json({ error: 'Admin profile not found.' });
    return;
  }
  const secret = generateBase32Secret();
  db.prepare('UPDATE admin_profiles SET totp_secret = ?, mfa_enabled = 0 WHERE id = ?').run(secret, profile.id);
  const { otpauthUrl, qrDataUrl } = await buildTotpProvisioning(profile.email, secret);
  res.json({ secret, otpauthUrl, qrDataUrl });
});

app.post('/api/admin/auth/mfa/confirm', requireAdmin, (req: AuthedRequest, res) => {
  const { code } = req.body || {};
  const profile = getAdminProfile();
  if (!profile || !profile.totp_secret) {
    res.status(400).json({ error: 'MFA setup was not initiated.' });
    return;
  }
  if (typeof code !== 'string' || !verifyTotp(profile.totp_secret, code)) {
    res.status(400).json({ error: 'Incorrect 6-digit authenticator code. MFA was not enabled.' });
    return;
  }
  const plainRecoveryCodes = Array.from({ length: 6 }, () => crypto.randomBytes(4).toString('hex').toUpperCase());
  const hashedCodes = plainRecoveryCodes.map((c) => hashPassword(c));
  db.prepare('UPDATE admin_profiles SET mfa_enabled = 1, recovery_codes_json = ? WHERE id = ?')
    .run(JSON.stringify(hashedCodes), profile.id);
  res.json({ mfaEnabled: true, recoveryCodes: plainRecoveryCodes });
});

app.post('/api/admin/auth/mfa/disable', requireAdmin, (req: AuthedRequest, res) => {
  const profile = getAdminProfile();
  if (!profile) {
    res.status(400).json({ error: 'Admin profile not found.' });
    return;
  }
  db.prepare("UPDATE admin_profiles SET mfa_enabled = 0, totp_secret = NULL, recovery_codes_json = '[]' WHERE id = ?").run(profile.id);
  res.json({ mfaEnabled: false });
});

// ==========================================
// PROTECTED ADMIN APIs
// ==========================================
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const destinations = hydrateDestinations('1=1');
  const articles = hydrateArticles('1=1');
  const settings = getAllSettingsAdmin();
  const governorates = db.prepare(`
    SELECT g.*,
      (SELECT COUNT(*) FROM destinations d WHERE d.governorate_id = g.id AND d.status = 'published') as published_count,
      (SELECT COUNT(*) FROM destinations d WHERE d.governorate_id = g.id) as total_count
    FROM governorates g
    ORDER BY g.name_ar ASC
  `).all();
  const categories = db.prepare('SELECT * FROM destination_categories ORDER BY sort_order ASC').all();
  const articleCategories = db.prepare('SELECT * FROM article_categories ORDER BY sort_order ASC').all();
  const experiences = db.prepare('SELECT * FROM experiences ORDER BY sort_order ASC').all();
  const tripRecommendations = db.prepare('SELECT * FROM trip_recommendations ORDER BY sort_order ASC').all().map((t: any) => ({
    ...t,
    highlights_ar: JSON.parse(t.highlights_ar || '[]'),
    highlights_en: JSON.parse(t.highlights_en || '[]'),
    destination_slugs: JSON.parse(t.destination_slugs || '[]')
  }));
  const notifications = db.prepare('SELECT * FROM notifications ORDER BY is_dismissed ASC, created_at DESC LIMIT 50').all();
  const suggestedUpdates = db.prepare(`
    SELECT su.*, dt.name as destination_name_ar
    FROM suggested_updates su
    JOIN destination_translations dt ON dt.destination_id = su.destination_id AND dt.lang = 'ar'
    ORDER BY CASE su.status WHEN 'pending' THEN 0 ELSE 1 END, su.created_at DESC
    LIMIT 60
  `).all();
  const monitoringResults = db.prepare(`
    SELECT mr.*, dt.name as destination_name_ar
    FROM monitoring_results mr
    LEFT JOIN destination_translations dt ON dt.destination_id = mr.destination_id AND dt.lang = 'ar'
    ORDER BY mr.checked_at DESC LIMIT 40
  `).all();
  const priceHistory = db.prepare(`
    SELECT ph.*, dt.name as destination_name_ar
    FROM price_history ph
    JOIN destination_translations dt ON dt.destination_id = ph.destination_id AND dt.lang = 'ar'
    ORDER BY ph.recorded_at DESC LIMIT 40
  `).all();

  const profile = getAdminProfile();

  res.json({
    destinations,
    articles,
    settings,
    governorates,
    categories,
    articleCategories,
    experiences,
    tripRecommendations,
    notifications,
    suggestedUpdates,
    monitoringResults,
    priceHistory,
    mfaEnabled: Boolean(profile?.mfa_enabled),
    emailProviderConfigured: Boolean((process.env.RESEND_API_KEY || '').trim() && (process.env.RESEND_FROM_EMAIL || '').trim())
  });
});

// --- Admin Destination CRUD ---
app.post('/api/admin/destinations', requireAdmin, (req, res) => {
  const body = req.body || {};
  const id = crypto.randomUUID();
  const slug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  if (!slug || !body.governorate_id || !body.category_id || !body.translations?.ar?.name) {
    res.status(400).json({ error: 'Slug, governorate, category, and Arabic name are required.' });
    return;
  }

  try {
    db.prepare(`
      INSERT INTO destinations (
        id, slug, governorate_id, category_id, environment_type, cost_tier, price_verified,
        latitude, longitude, coordinates_verified, status, is_featured, featured_order, display_order,
        official_website, facebook_url, instagram_url, phone, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, slug, Number(body.governorate_id), Number(body.category_id),
      body.environment_type || 'nature', body.cost_tier || 'unannounced',
      body.price_verified ? 1 : 0,
      body.latitude != null && body.latitude !== '' ? Number(body.latitude) : null,
      body.longitude != null && body.longitude !== '' ? Number(body.longitude) : null,
      body.coordinates_verified ? 1 : 0,
      body.status || 'draft',
      body.is_featured ? 1 : 0, Number(body.featured_order ?? 999), Number(body.display_order ?? 999),
      sanitizeSafeUrl(body.official_website), sanitizeSafeUrl(body.facebook_url), sanitizeSafeUrl(body.instagram_url),
      typeof body.phone === 'string' ? body.phone.trim() || null : null,
      body.last_verified_at || new Date().toISOString().slice(0, 10)
    );

    for (const lang of ['ar', 'en'] as const) {
      const t = body.translations?.[lang] || body.translations?.ar || {};
      db.prepare(`
        INSERT INTO destination_translations (
          id, destination_id, lang, name, location_label, short_intro, history_culture,
          facilities, best_season, price_display, price_details_json, visitor_advice, directions, opening_hours
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(), id, lang,
        t.name || body.translations.ar.name,
        t.location_label || '',
        t.short_intro || '',
        t.history_culture || '',
        t.facilities || '',
        t.best_season || '',
        t.price_display || (lang === 'ar' ? 'السعر غير معلن' : 'Price Not Announced'),
        JSON.stringify(t.price_details || []),
        t.visitor_advice || '',
        t.directions || '',
        t.opening_hours || ''
      );
    }

    if (Array.isArray(body.experience_ids)) {
      const insExp = db.prepare('INSERT OR IGNORE INTO destination_experiences (destination_id, experience_id) VALUES (?, ?)');
      for (const eid of body.experience_ids) insExp.run(id, Number(eid));
    }

    if (Array.isArray(body.sources)) {
      const insSrc = db.prepare("INSERT INTO content_sources (id, entity_type, entity_id, source_name, source_url, verified_at) VALUES (?, 'destination', ?, ?, ?, ?)");
      for (const s of body.sources) {
        const safeUrl = sanitizeSafeUrl(s.source_url);
        if (s.source_name && safeUrl) {
          insSrc.run(crypto.randomUUID(), id, s.source_name, safeUrl, s.verified_at || new Date().toISOString().slice(0, 10));
        }
      }
    }

    const created = hydrateDestinations('d.id = ?', [id])[0];
    res.status(201).json({ destination: created });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to create destination' });
  }
});

app.put('/api/admin/destinations/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const body = req.body || {};
  const existing = db.prepare('SELECT id FROM destinations WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Destination not found' });
    return;
  }

  db.prepare(`
    UPDATE destinations SET
      governorate_id = ?, category_id = ?, environment_type = ?, cost_tier = ?, price_verified = ?,
      latitude = ?, longitude = ?, coordinates_verified = ?, status = ?, is_featured = ?,
      featured_order = ?, display_order = ?, official_website = ?, facebook_url = ?, instagram_url = ?,
      phone = ?, last_verified_at = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    Number(body.governorate_id), Number(body.category_id), body.environment_type || 'nature',
    body.cost_tier || 'unannounced', body.price_verified ? 1 : 0,
    body.latitude != null && body.latitude !== '' ? Number(body.latitude) : null,
    body.longitude != null && body.longitude !== '' ? Number(body.longitude) : null,
    body.coordinates_verified ? 1 : 0, body.status || 'published', body.is_featured ? 1 : 0,
    Number(body.featured_order ?? 999), Number(body.display_order ?? 999),
    sanitizeSafeUrl(body.official_website), sanitizeSafeUrl(body.facebook_url), sanitizeSafeUrl(body.instagram_url),
    typeof body.phone === 'string' ? body.phone.trim() || null : null,
    body.last_verified_at || new Date().toISOString().slice(0, 10),
    id
  );

  for (const lang of ['ar', 'en'] as const) {
    const t = body.translations?.[lang];
    if (!t) continue;
    db.prepare(`
      INSERT INTO destination_translations (
        id, destination_id, lang, name, location_label, short_intro, history_culture,
        facilities, best_season, price_display, price_details_json, visitor_advice, directions, opening_hours
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(destination_id, lang) DO UPDATE SET
        name = excluded.name, location_label = excluded.location_label, short_intro = excluded.short_intro,
        history_culture = excluded.history_culture, facilities = excluded.facilities, best_season = excluded.best_season,
        price_display = excluded.price_display, price_details_json = excluded.price_details_json,
        visitor_advice = excluded.visitor_advice, directions = excluded.directions, opening_hours = excluded.opening_hours
    `).run(
      crypto.randomUUID(), id, lang, t.name || '', t.location_label || '', t.short_intro || '',
      t.history_culture || '', t.facilities || '', t.best_season || '',
      t.price_display || '', JSON.stringify(t.price_details || []),
      t.visitor_advice || '', t.directions || '', t.opening_hours || ''
    );
  }

  if (Array.isArray(body.experience_ids)) {
    db.prepare('DELETE FROM destination_experiences WHERE destination_id = ?').run(id);
    const insExp = db.prepare('INSERT OR IGNORE INTO destination_experiences (destination_id, experience_id) VALUES (?, ?)');
    for (const eid of body.experience_ids) insExp.run(id, Number(eid));
  }

  if (Array.isArray(body.sources)) {
    db.prepare("DELETE FROM content_sources WHERE entity_type = 'destination' AND entity_id = ?").run(id);
    const insSrc = db.prepare("INSERT INTO content_sources (id, entity_type, entity_id, source_name, source_url, verified_at) VALUES (?, 'destination', ?, ?, ?, ?)");
    for (const s of body.sources) {
      const safeUrl = sanitizeSafeUrl(s.source_url);
      if (s.source_name && safeUrl) {
        insSrc.run(crypto.randomUUID(), id, s.source_name, safeUrl, s.verified_at || new Date().toISOString().slice(0, 10));
      }
    }
  }

  res.json({ destination: hydrateDestinations('d.id = ?', [id])[0] });
});

app.patch('/api/admin/destinations/reorder', requireAdmin, (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items)) {
    res.status(400).json({ error: 'Items array is required.' });
    return;
  }
  const stmt = db.prepare('UPDATE destinations SET is_featured = ?, featured_order = ?, display_order = ? WHERE id = ?');
  for (const it of items) {
    stmt.run(it.is_featured ? 1 : 0, Number(it.featured_order ?? 999), Number(it.display_order ?? 999), String(it.id));
  }
  res.json({ ok: true });
});

app.delete('/api/admin/destinations/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM destinations WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// --- Destination Image Upload & Gallery Management ---
app.post('/api/admin/destinations/:id/images', requireAdmin, upload.single('image'), (req, res) => {
  const destId = String(req.params.id);
  const dest = db.prepare('SELECT id FROM destinations WHERE id = ?').get(destId);
  if (!dest) {
    res.status(404).json({ error: 'Destination not found' });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: 'No image file provided.' });
    return;
  }
  const imgId = crypto.randomUUID();
  const url = `/uploads/${req.file.filename}`;
  const { alt_ar = '', alt_en = '', author = '', license = '', source_url = '', is_cover = '0' } = req.body || {};
  if (is_cover === '1' || is_cover === 'true') {
    db.prepare('UPDATE destination_images SET is_cover = 0 WHERE destination_id = ?').run(destId);
  }
  const maxSort = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM destination_images WHERE destination_id = ?').get(destId) as { m: number }).m;
  db.prepare(`
    INSERT INTO destination_images (id, destination_id, url, alt_ar, alt_en, author, license, source_url, is_cover, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    imgId, destId, url,
    String(alt_ar || 'صورة موثّقة للوجهة'),
    String(alt_en || 'Verified destination photograph'),
    String(author || 'Admin Uploaded'),
    String(license || 'Verified Permission'),
    sanitizeSafeUrl(source_url) || null,
    is_cover === '1' || is_cover === 'true' ? 1 : 0,
    maxSort + 1
  );
  res.status(201).json({ destination: hydrateDestinations('d.id = ?', [destId])[0] });
});

app.patch('/api/admin/destinations/:id/images/reorder', requireAdmin, (req, res) => {
  const destId = String(req.params.id);
  const { imageIds, coverId } = req.body || {};
  if (Array.isArray(imageIds)) {
    const stmt = db.prepare('UPDATE destination_images SET sort_order = ? WHERE id = ? AND destination_id = ?');
    imageIds.forEach((imgId: string, idx: number) => stmt.run(idx, imgId, destId));
  }
  if (coverId) {
    db.prepare('UPDATE destination_images SET is_cover = 0 WHERE destination_id = ?').run(destId);
    db.prepare('UPDATE destination_images SET is_cover = 1 WHERE id = ? AND destination_id = ?').run(coverId, destId);
  }
  res.json({ destination: hydrateDestinations('d.id = ?', [destId])[0] });
});

app.delete('/api/admin/destinations/:destId/images/:imgId', requireAdmin, (req, res) => {
  const img = db.prepare('SELECT * FROM destination_images WHERE id = ? AND destination_id = ?').get(req.params.imgId, req.params.destId) as any;
  if (!img) {
    res.status(404).json({ error: 'Image not found' });
    return;
  }
  db.prepare('DELETE FROM destination_images WHERE id = ?').run(img.id);
  if (typeof img.url === 'string' && img.url.startsWith('/uploads/')) {
    const filename = path.basename(img.url);
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  }
  res.json({ destination: hydrateDestinations('d.id = ?', [req.params.destId])[0] });
});

// --- Admin Articles & Categories CRUD ---
app.post('/api/admin/articles', requireAdmin, (req, res) => {
  const body = req.body || {};
  const id = crypto.randomUUID();
  const slug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  if (!slug || !body.category_id || !body.translations?.ar?.title) {
    res.status(400).json({ error: 'Slug, category, and Arabic title are required.' });
    return;
  }
  try {
    const today = new Date().toISOString().slice(0, 10);
    db.prepare(`
      INSERT INTO articles (id, slug, category_id, cover_image_url, cover_image_source, cover_image_license, status, published_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, slug, Number(body.category_id),
      typeof body.cover_image_url === 'string' && body.cover_image_url.trim() ? body.cover_image_url.trim() : null,
      sanitizeSafeUrl(body.cover_image_source),
      typeof body.cover_image_license === 'string' ? body.cover_image_license.trim() || null : null,
      body.status || 'draft',
      body.status === 'published' ? (body.published_at || today) : null,
      today
    );
    for (const lang of ['ar', 'en'] as const) {
      const t = body.translations?.[lang] || body.translations?.ar || {};
      db.prepare('INSERT INTO article_translations (id, article_id, lang, title, intro, body_markdown) VALUES (?, ?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), id, lang, t.title || '', t.intro || '', t.body_markdown || '');
    }
    if (Array.isArray(body.sources)) {
      const insSrc = db.prepare("INSERT INTO content_sources (id, entity_type, entity_id, source_name, source_url, verified_at) VALUES (?, 'article', ?, ?, ?, ?)");
      for (const s of body.sources) {
        const safeUrl = sanitizeSafeUrl(s.source_url);
        if (s.source_name && safeUrl) insSrc.run(crypto.randomUUID(), id, s.source_name, safeUrl, today);
      }
    }
    res.status(201).json({ article: hydrateArticles('a.id = ?', [id])[0] });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to create article' });
  }
});

app.put('/api/admin/articles/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const body = req.body || {};
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    UPDATE articles SET category_id = ?, cover_image_url = ?, cover_image_source = ?, cover_image_license = ?,
    status = ?, published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?
  `).run(
    Number(body.category_id),
    typeof body.cover_image_url === 'string' && body.cover_image_url.trim() ? body.cover_image_url.trim() : null,
    sanitizeSafeUrl(body.cover_image_source),
    typeof body.cover_image_license === 'string' ? body.cover_image_license.trim() || null : null,
    body.status || 'draft',
    body.status === 'published' ? today : null,
    today,
    id
  );
  for (const lang of ['ar', 'en'] as const) {
    const t = body.translations?.[lang];
    if (!t) continue;
    db.prepare(`
      INSERT INTO article_translations (id, article_id, lang, title, intro, body_markdown) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(article_id, lang) DO UPDATE SET title = excluded.title, intro = excluded.intro, body_markdown = excluded.body_markdown
    `).run(crypto.randomUUID(), id, lang, t.title || '', t.intro || '', t.body_markdown || '');
  }
  if (Array.isArray(body.sources)) {
    db.prepare("DELETE FROM content_sources WHERE entity_type = 'article' AND entity_id = ?").run(id);
    const insSrc = db.prepare("INSERT INTO content_sources (id, entity_type, entity_id, source_name, source_url, verified_at) VALUES (?, 'article', ?, ?, ?, ?)");
    for (const s of body.sources) {
      const safeUrl = sanitizeSafeUrl(s.source_url);
      if (s.source_name && safeUrl) insSrc.run(crypto.randomUUID(), id, s.source_name, safeUrl, today);
    }
  }
  res.json({ article: hydrateArticles('a.id = ?', [id])[0] });
});

app.delete('/api/admin/articles/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM articles WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/article-categories', requireAdmin, (req, res) => {
  const { slug, name_ar, name_en } = req.body || {};
  if (!slug || !name_ar || !name_en) {
    res.status(400).json({ error: 'Slug, Arabic name, and English name required.' });
    return;
  }
  db.prepare('INSERT INTO article_categories (slug, name_ar, name_en, sort_order) VALUES (?, ?, ?, 99)')
    .run(String(slug).trim().toLowerCase(), String(name_ar).trim(), String(name_en).trim());
  res.json({ categories: db.prepare('SELECT * FROM article_categories ORDER BY sort_order ASC').all() });
});

// --- Admin Settings & Release Mode (Public Beta <-> Official Launch) ---
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const updates = req.body || {};
  const stmt = db.prepare(`
    INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')
  `);
  for (const [k, v] of Object.entries(updates)) {
    stmt.run(k, JSON.stringify(v));
  }
  res.json({ settings: getAllSettingsAdmin() });
});

// --- Monitoring, Notifications & Suggested Updates ---
app.post('/api/admin/monitoring/run', requireAdmin, async (req, res) => {
  const limit = Number(req.body?.limit || 10);
  const summary = await runMonitoringCycle({ limit, triggerSource: 'admin_manual' });
  res.json(summary);
});

app.post('/api/admin/suggested-updates', requireAdmin, async (req, res) => {
  const { destination_id, field_name, old_value, suggested_value, source_url } = req.body || {};
  const safeUrl = sanitizeSafeUrl(source_url);
  if (!destination_id || !field_name || !suggested_value || !safeUrl) {
    res.status(400).json({ error: 'Destination, field, suggested value, and valid source URL are required.' });
    return;
  }
  const sugId = crypto.randomUUID();
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO suggested_updates (id, destination_id, field_name, old_value, suggested_value, source_url, verified_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(sugId, destination_id, field_name, old_value || '', suggested_value, safeUrl, today);

  const destName = (db.prepare("SELECT name FROM destination_translations WHERE destination_id = ? AND lang = 'ar'").get(destination_id) as any)?.name || destination_id;

  const settings = getAllSettingsAdmin();
  let emailSent = false;
  if (settings?.notifications_config?.email_enabled && settings?.notifications_config?.admin_notification_email) {
    const emailRes = await sendAdminNotificationEmail({
      toEmail: settings.notifications_config.admin_notification_email,
      subject: `TAWAF Review Task: ${destName}`,
      htmlBody: `<p>New suggested update recorded for <strong>${destName}</strong> (${field_name}): ${suggested_value}</p>`
    });
    emailSent = emailRes.sent;
  }

  db.prepare(`
    INSERT INTO notifications (id, category, title_ar, title_en, message_ar, message_en, related_destination_id, related_update_id, email_sent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    field_name === 'price_display' ? 'price_change' : 'info_change',
    `مهمة مراجعة: ${destName}`,
    `Review task: ${destName}`,
    `اقتراح تحديث (${field_name}) بانتظار موافقتك قبل النشر.`,
    `Suggested update (${field_name}) awaiting administrator approval.`,
    destination_id,
    sugId,
    emailSent ? 1 : 0
  );

  res.status(201).json({ id: sugId });
});

app.post('/api/admin/suggested-updates/:id/approve', requireAdmin, (req, res) => {
  const sug = db.prepare('SELECT * FROM suggested_updates WHERE id = ?').get(req.params.id) as any;
  if (!sug) {
    res.status(404).json({ error: 'Suggested update not found' });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);

  if (sug.field_name === 'price_display') {
    db.prepare("UPDATE destination_translations SET price_display = ? WHERE destination_id = ? AND lang = 'ar'").run(sug.suggested_value, sug.destination_id);
    db.prepare('UPDATE destinations SET price_verified = 1, last_verified_at = ?, updated_at = datetime(\'now\') WHERE id = ?').run(today, sug.destination_id);
    db.prepare('INSERT INTO price_history (id, destination_id, old_price, new_price, source_url) VALUES (?, ?, ?, ?, ?)')
      .run(crypto.randomUUID(), sug.destination_id, sug.old_value, sug.suggested_value, sug.source_url);
  } else if (['official_website', 'facebook_url', 'instagram_url', 'phone'].includes(sug.field_name)) {
    db.prepare(`UPDATE destinations SET ${sug.field_name} = ?, last_verified_at = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(sug.suggested_value, today, sug.destination_id);
  } else if (['opening_hours', 'directions', 'facilities'].includes(sug.field_name)) {
    db.prepare(`UPDATE destination_translations SET ${sug.field_name} = ? WHERE destination_id = ? AND lang = 'ar'`)
      .run(sug.suggested_value, sug.destination_id);
    db.prepare("UPDATE destinations SET last_verified_at = ?, updated_at = datetime('now') WHERE id = ?").run(today, sug.destination_id);
  }

  db.prepare("UPDATE suggested_updates SET status = 'approved', reviewed_at = datetime('now') WHERE id = ?").run(sug.id);
  db.prepare('UPDATE notifications SET is_dismissed = 1 WHERE related_update_id = ?').run(sug.id);
  res.json({ ok: true });
});

app.post('/api/admin/suggested-updates/:id/dismiss', requireAdmin, (req, res) => {
  db.prepare("UPDATE suggested_updates SET status = 'dismissed', reviewed_at = datetime('now') WHERE id = ?").run(req.params.id);
  db.prepare('UPDATE notifications SET is_dismissed = 1 WHERE related_update_id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/notifications/:id/dismiss', requireAdmin, (req, res) => {
  db.prepare('UPDATE notifications SET is_dismissed = 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Scheduled Monitoring Endpoint (for GitHub Actions monthly workflow)
app.post('/api/cron/monthly-monitoring', async (req, res) => {
  const cronSecret = (process.env.MONITORING_CRON_SECRET || '').trim();
  const auth = req.headers.authorization || '';
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    res.status(401).json({ error: 'Invalid or unconfigured cron secret.' });
    return;
  }
  const summary = await runMonitoringCycle({ limit: 50, triggerSource: 'github_actions_monthly' });
  res.json(summary);
});

// --- Backup & Restore (JSON & CSV) ---
app.get('/api/admin/backup/export', requireAdmin, (req, res) => {
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  const destinations = hydrateDestinations('1=1');
  const articles = hydrateArticles('1=1');
  const categories = db.prepare('SELECT * FROM destination_categories').all();
  const articleCategories = db.prepare('SELECT * FROM article_categories').all();
  const experiences = db.prepare('SELECT * FROM experiences').all();
  const tripRecommendations = db.prepare('SELECT * FROM trip_recommendations').all();
  const settings = getAllSettingsAdmin();

  if (format === 'csv') {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['slug', 'status', 'governorate_ar', 'governorate_en', 'category_ar', 'name_ar', 'name_en', 'price_ar', 'latitude', 'longitude', 'last_verified_at', 'image_count'];
    const lines = [
      headers.join(','),
      ...destinations.map((d) => [
        esc(d.slug), esc(d.status), esc(d.gov_name_ar), esc(d.gov_name_en), esc(d.cat_name_ar),
        esc(d.translations.ar?.name), esc(d.translations.en?.name), esc(d.translations.ar?.price_display),
        esc(d.latitude), esc(d.longitude), esc(d.last_verified_at), esc(d.images.length)
      ].join(','))
    ];
    res.setHeader('Content-Disposition', `attachment; filename="tawaf-destinations-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.type('text/csv; charset=utf-8').send('\uFEFF' + lines.join('\n'));
    return;
  }

  const backupPayload = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    note: 'Includes all structured relational records, metadata, sources, and image URL manifest. Binary image files in /public/images/destinations and /public/uploads should be archived separately via Git or Supabase Storage.',
    destinations,
    articles,
    categories,
    articleCategories,
    experiences,
    tripRecommendations,
    settings
  };
  res.setHeader('Content-Disposition', `attachment; filename="tawaf-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(backupPayload);
});

app.post('/api/admin/backup/restore', requireAdmin, (req, res) => {
  const data = req.body;
  if (!data || !Array.isArray(data.destinations) || !data.settings) {
    res.status(400).json({ error: 'Invalid backup JSON structure.' });
    return;
  }
  try {
    db.exec('BEGIN IMMEDIATE');
    // Restore settings
    const upSet = db.prepare(`
      INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')
    `);
    for (const [k, v] of Object.entries(data.settings)) {
      upSet.run(k, JSON.stringify(v));
    }

    // Restore destinations safely by ID/slug
    for (const d of data.destinations) {
      if (!d.id || !d.slug) continue;
      db.prepare(`
        INSERT INTO destinations (
          id, slug, governorate_id, category_id, environment_type, cost_tier, price_verified,
          latitude, longitude, coordinates_verified, status, is_featured, featured_order, display_order,
          official_website, facebook_url, instagram_url, phone, last_verified_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          status = excluded.status, is_featured = excluded.is_featured, featured_order = excluded.featured_order,
          display_order = excluded.display_order, price_verified = excluded.price_verified,
          last_verified_at = excluded.last_verified_at, updated_at = datetime('now')
      `).run(
        d.id, d.slug, Number(d.governorate_id), Number(d.category_id), d.environment_type || 'nature',
        d.cost_tier || 'unannounced', d.price_verified ? 1 : 0, d.latitude ?? null, d.longitude ?? null,
        d.coordinates_verified ? 1 : 0, d.status || 'published', d.is_featured ? 1 : 0,
        Number(d.featured_order ?? 999), Number(d.display_order ?? 999),
        d.official_website || null, d.facebook_url || null, d.instagram_url || null, d.phone || null, d.last_verified_at || null
      );
      for (const lang of ['ar', 'en'] as const) {
        const t = d.translations?.[lang];
        if (!t) continue;
        db.prepare(`
          INSERT INTO destination_translations (
            id, destination_id, lang, name, location_label, short_intro, history_culture,
            facilities, best_season, price_display, price_details_json, visitor_advice, directions, opening_hours
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(destination_id, lang) DO UPDATE SET
            name = excluded.name, short_intro = excluded.short_intro, price_display = excluded.price_display
        `).run(
          t.id || crypto.randomUUID(), d.id, lang, t.name || '', t.location_label || '', t.short_intro || '',
          t.history_culture || '', t.facilities || '', t.best_season || '', t.price_display || '',
          JSON.stringify(t.price_details || []), t.visitor_advice || '', t.directions || '', t.opening_hours || ''
        );
      }
    }
    db.exec('COMMIT');
    res.json({ ok: true, restoredDestinations: data.destinations.length });
  } catch (err: any) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err?.message || 'Restore failed' });
  }
});

// Error handler for Multer/API
app.use((err: any, _req: Request, res: Response, next: any) => {
  if (err) {
    res.status(400).json({ error: err.message || 'Bad request' });
    return;
  }
  next();
});

// ==========================================
// VITE / PRODUCTION STATIC SERVER (PORT 3000)
// ==========================================
async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TAWAF server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
