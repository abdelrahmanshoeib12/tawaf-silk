import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return (process.env.SESSION_SECRET || '').trim() || EPHEMERAL_SECRET;
}

// --- Password Hashing (scrypt) ---
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

// --- RFC 6238 TOTP Implementation (Zero external dependency risk) ---
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateBase32Secret(byteLen = 20): string {
  const bytes = crypto.randomBytes(byteLen);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32ToBuffer(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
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

function generateHotp(secretBuffer: Buffer, counter: number): string {
  const buf = Buffer.alloc(8);
  let tmp = BigInt(counter);
  for (let i = 7; i >= 0; i--) {
    buf[i] = Number(tmp & 0xffn);
    tmp >>= 8n;
  }
  const hmac = crypto.createHmac('sha1', secretBuffer).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export function verifyTotp(secretBase32: string, token: string): boolean {
  const cleanToken = token.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanToken)) return false;
  const key = base32ToBuffer(secretBase32);
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (const offset of [-1, 0, 1]) {
    const expected = generateHotp(key, currentStep + offset);
    if (crypto.timingSafeEqual(Buffer.from(cleanToken), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
}

export async function buildTotpProvisioning(email: string, secret: string) {
  const issuer = 'TAWAF';
  const label = encodeURIComponent(`${issuer}:${email}`);
  const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { width: 220, margin: 1 });
  return { otpauthUrl, qrDataUrl };
}

// --- Signed Bearer Session Tokens (Stored in React Memory Only) ---
export interface SessionPayload {
  sub: string;
  email: string;
  mfaVerified: boolean;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>, ttlMs = 1000 * 60 * 60 * 8): string {
  const full: SessionPayload = { ...payload, exp: Date.now() + ttlMs };
  const data = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

// --- Sliding-Window Login Rate Limiter ---
const loginAttempts = new Map<string, number[]>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const timestamps = (loginAttempts.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  loginAttempts.set(key, timestamps);
  if (timestamps.length >= MAX_ATTEMPTS) {
    const oldest = timestamps[0];
    return { allowed: false, retryAfterSeconds: Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000) };
  }
  return { allowed: true };
}

export function recordFailedAttempt(key: string) {
  const now = Date.now();
  const timestamps = (loginAttempts.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  timestamps.push(now);
  loginAttempts.set(key, timestamps);
}

export function clearRateLimit(key: string) {
  loginAttempts.delete(key);
}

// --- Admin Profile Helpers ---
export interface AdminRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  mfa_enabled: number;
  totp_secret: string | null;
  recovery_codes_json: string;
}

export function getAdminProfile(): AdminRow | null {
  const row = db.prepare('SELECT * FROM admin_profiles LIMIT 1').get() as AdminRow | undefined;
  return row || null;
}

export function isEnvAdminConfigured(): boolean {
  return Boolean((process.env.ADMIN_PASSWORD || '').trim());
}

export interface AuthedRequest extends Request {
  adminSession?: SessionPayload;
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: authentication required' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload || !payload.mfaVerified) {
    res.status(401).json({ error: 'Unauthorized: invalid, expired, or unverified MFA session' });
    return;
  }
  req.adminSession = payload;
  next();
}
