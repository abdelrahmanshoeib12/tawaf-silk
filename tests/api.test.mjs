import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 3099;
const BASE = `http://127.0.0.1:${PORT}`;
const TEST_DB = path.resolve('/tmp', `tawaf-test-${Date.now()}.db`);

// Local RFC 6238 TOTP generator for end-to-end 2FA test
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32ToBuffer(base32) {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function generateTotp(secretBase32) {
  const key = base32ToBuffer(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buf = Buffer.alloc(8);
  let tmp = BigInt(counter);
  for (let i = 7; i >= 0; i--) {
    buf[i] = Number(tmp & 0xffn);
    tmp >>= 8n;
  }
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/public/bootstrap`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Test server did not start in time.');
}

async function jsonReq(pathName, options = {}) {
  const res = await fetch(`${BASE}${pathName}`, options);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

async function runTests() {
  const child = spawn('npx', ['tsx', 'server.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: 'development',
      TAWAF_DB_PATH: TEST_DB,
      ADMIN_PASSWORD: '',
      ADMIN_EMAIL: '',
      SESSION_SECRET: 'test-session-secret-key-for-verification',
      MONITORING_CRON_SECRET: 'test-cron-secret'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  try {
    await waitForServer();
    console.log('1. Testing Public APIs & Seed Integrity...');
    const boot = await jsonReq('/api/public/bootstrap');
    assert.equal(boot.status, 200);
    assert.equal(boot.data.governorates.length, 27, 'Must have all 27 Egyptian governorates');
    assert.equal(boot.data.categories.length, 10);
    assert.equal(boot.data.experiences.length, 10);
    assert.equal(boot.data.tripRecommendations.length, 5);
    assert.equal(boot.data.settings.release_mode, 'beta');
    assert.equal(boot.data.settings.brand.developer_credit, 'Designed & Developed by Abdelrahman Shoaib');

    const dests = await jsonReq('/api/public/destinations');
    assert.equal(dests.status, 200);
    assert.equal(dests.data.total, 50, 'Must seed all 50 verified rural destinations');

    const fayoumDests = await jsonReq('/api/public/destinations?gov=fayoum');
    assert.equal(fayoumDests.status, 200);
    assert.equal(fayoumDests.data.total, 3);

    const searchTunis = await jsonReq('/api/public/destinations?q=' + encodeURIComponent('تونس'));
    assert.equal(searchTunis.status, 200);
    assert.ok(searchTunis.data.destinations.some((d) => d.slug === 'tunis'));

    const tunisDetail = await jsonReq('/api/public/destinations/tunis');
    assert.equal(tunisDetail.status, 200);
    assert.equal(tunisDetail.data.destination.slug, 'tunis');
    assert.ok(tunisDetail.data.destination.sources.length >= 1);

    const articles = await jsonReq('/api/public/articles');
    assert.equal(articles.status, 200);
    assert.equal(articles.data.total, 10);

    const robotsBeta = await fetch(`${BASE}/robots.txt`).then((r) => r.text());
    assert.ok(robotsBeta.includes('Public Beta'));

    const sitemap = await fetch(`${BASE}/sitemap.xml`).then((r) => r.text());
    assert.ok(sitemap.includes('/destinations/tunis'));
    assert.ok(sitemap.includes('/blog/'));

    console.log('2. Testing Unauthorized Access & Cron Auth...');
    const unauthOverview = await jsonReq('/api/admin/overview');
    assert.equal(unauthOverview.status, 401);

    const unauthCron = await jsonReq('/api/cron/monthly-monitoring', { method: 'POST' });
    assert.equal(unauthCron.status, 401);

    console.log('3. Testing SSRF URL Validator...');
    const { validateSafePublicUrl } = await import('../server/monitoring.ts');
    assert.equal((await validateSafePublicUrl('http://127.0.0.1/admin')).safe, false);
    assert.equal((await validateSafePublicUrl('http://169.254.169.254/latest/meta-data')).safe, false);
    assert.equal((await validateSafePublicUrl('http://localhost:3000')).safe, false);
    assert.equal((await validateSafePublicUrl('file:///etc/passwd')).safe, false);
    assert.equal((await validateSafePublicUrl('https://tawaf-eg.github.io/')).safe, true);

    console.log('4. Testing First-Run Admin Claim & Single-Admin Lock...');
    const authStatus = await jsonReq('/api/admin/auth/status');
    assert.equal(authStatus.data.needsSetup, true);

    const claim = await jsonReq('/api/admin/auth/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@tawaf.example',
        password: 'StrongPassword123!',
        displayName: 'Abdelrahman Shoaib'
      })
    });
    assert.equal(claim.status, 200);
    assert.ok(claim.data.token);
    let token = claim.data.token;

    const secondClaim = await jsonReq('/api/admin/auth/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'attacker@example.com',
        password: 'AnotherPassword123!'
      })
    });
    assert.equal(secondClaim.status, 403, 'Second admin claim must be rejected');

    console.log('5. Testing TOTP 2FA Enrollment, Pending-Token Guard & Verification...');
    const mfaSetup = await jsonReq('/api/admin/auth/mfa/setup', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(mfaSetup.status, 200);
    assert.ok(mfaSetup.data.secret);
    assert.ok(mfaSetup.data.qrDataUrl.startsWith('data:image/png;base64,'));

    const totpCode = generateTotp(mfaSetup.data.secret);
    const mfaConfirm = await jsonReq('/api/admin/auth/mfa/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code: totpCode })
    });
    assert.equal(mfaConfirm.status, 200);
    assert.equal(mfaConfirm.data.mfaEnabled, true);
    assert.equal(mfaConfirm.data.recoveryCodes.length, 6);

    // Login again: must require 2FA and pendingToken must NOT grant admin access
    const loginMfa = await jsonReq('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tawaf.example', password: 'StrongPassword123!' })
    });
    assert.equal(loginMfa.status, 200);
    assert.equal(loginMfa.data.mfaRequired, true);
    const pendingToken = loginMfa.data.pendingToken;

    const pendingAccess = await jsonReq('/api/admin/overview', {
      headers: { Authorization: `Bearer ${pendingToken}` }
    });
    assert.equal(pendingAccess.status, 401, 'Pending MFA token must be rejected by protected routes');

    const verifyMfa = await jsonReq('/api/admin/auth/verify-mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pendingToken, code: generateTotp(mfaSetup.data.secret) })
    });
    assert.equal(verifyMfa.status, 200);
    token = verifyMfa.data.token;

    console.log('6. Testing Login Rate Limiting...');
    for (let i = 0; i < 5; i++) {
      const fail = await jsonReq('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@tawaf.example', password: 'WrongPassword!' })
      });
      assert.equal(fail.status, 401);
    }
    const blocked = await jsonReq('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tawaf.example', password: 'WrongPassword!' })
    });
    assert.equal(blocked.status, 429, '6th failed login must trigger rate limit 429');

    console.log('7. Testing Destination CRUD & Article CRUD...');
    const overview = await jsonReq('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(overview.status, 200);
    const govId = overview.data.governorates[0].id;
    const catId = overview.data.categories[0].id;

    const createDest = await jsonReq('/api/admin/destinations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        slug: 'test-rural-village',
        governorate_id: govId,
        category_id: catId,
        environment_type: 'rural',
        cost_tier: 'unannounced',
        price_verified: false,
        status: 'published',
        translations: {
          ar: { name: 'قرية تجريبية', location_label: 'مصر', short_intro: 'وصف تجريبي', price_display: 'السعر غير معلن' },
          en: { name: 'Test Village', location_label: 'Egypt', short_intro: 'Test intro', price_display: 'Price Not Announced' }
        }
      })
    });
    assert.equal(createDest.status, 201);
    const createdDestId = createDest.data.destination.id;

    const deleteDest = await jsonReq(`/api/admin/destinations/${createdDestId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(deleteDest.status, 200);

    const createArt = await jsonReq('/api/admin/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        slug: 'test-rural-guide',
        category_id: overview.data.articleCategories[0].id,
        status: 'published',
        translations: {
          ar: { title: 'مقال تجريبي', intro: 'مقدمة', body_markdown: '## عنوان\nمحتوى' },
          en: { title: 'Test Guide', intro: 'Intro', body_markdown: '## Heading\nBody' }
        }
      })
    });
    assert.equal(createArt.status, 201);
    await jsonReq(`/api/admin/articles/${createArt.data.article.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('8. Testing Suggested Update Approval & Price History...');
    const tunisId = tunisDetail.data.destination.id;
    const sug = await jsonReq('/api/admin/suggested-updates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        destination_id: tunisId,
        field_name: 'price_display',
        old_value: tunisDetail.data.destination.translations.ar.price_display,
        suggested_value: '١٥٠ جنيهًا (محدّث)',
        source_url: 'https://tawaf-eg.github.io/'
      })
    });
    assert.equal(sug.status, 201);
    const approve = await jsonReq(`/api/admin/suggested-updates/${sug.data.id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(approve.status, 200);

    const afterOverview = await jsonReq('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.ok(afterOverview.data.priceHistory.some((p) => p.destination_id === tunisId && p.new_price === '١٥٠ جنيهًا (محدّث)'));

    console.log('9. Testing Release Mode Switcher (Public Beta <-> Official Launch)...');
    await jsonReq('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ release_mode: 'official' })
    });
    const robotsOfficial = await fetch(`${BASE}/robots.txt`).then((r) => r.text());
    assert.ok(robotsOfficial.includes('Allow: /'));

    await jsonReq('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ release_mode: 'beta' })
    });

    console.log('10. Testing Backup Export (JSON + CSV) & Restore...');
    const csvRes = await fetch(`${BASE}/api/admin/backup/export?format=csv`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('tunis'));

    const jsonBackup = await jsonReq('/api/admin/backup/export?format=json', {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(jsonBackup.status, 200);
    assert.equal(jsonBackup.data.destinations.length, 50);

    const restoreRes = await jsonReq('/api/admin/backup/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(jsonBackup.data)
    });
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.data.restoredDestinations, 50);

    console.log('ALL 10 END-TO-END TEST SUITES PASSED!');
  } finally {
    child.kill('SIGTERM');
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    if (fs.existsSync(TEST_DB + '-wal')) fs.unlinkSync(TEST_DB + '-wal');
    if (fs.existsSync(TEST_DB + '-shm')) fs.unlinkSync(TEST_DB + '-shm');
    if (stderr.trim()) {
      // Only surface unexpected server stderr if something went wrong
    }
  }
}

runTests().catch((err) => {
  console.error('TEST SUITE FAILED:', err);
  process.exit(1);
});
