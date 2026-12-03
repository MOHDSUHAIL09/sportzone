import crypto from 'crypto';
import type Database from 'better-sqlite3';
import type { NextFunction, Request, Response } from 'express';
import { genId, getDb } from './db.ts';

export type UserRole = 'super_admin' | 'admin' | 'user';
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'blocked';

export interface DbUserRow {
  id: string;
  username: string;
  full_name: string;
  email: string;
  mobile: string;
  role: UserRole;
  status: UserStatus;
  password_hash: string;
  transaction_password_hash: string | null;
  created_by_id: string | null;
  assigned_admin_id: string | null;
  virtual_balance: number;
  total_credits_received: number;
  total_credits_distributed: number;
  total_credits_returned: number;
  fund_transfer_enabled: number;
  withdrawal_enabled: number;
  blocked_reason: string | null;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface SafeUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  mobile: string;
  role: UserRole;
  status: UserStatus;
  createdById: string | null;
  createdByUsername?: string | null;
  assignedAdminId: string | null;
  assignedAdminUsername?: string | null;
  virtualBalance: number;
  totalCreditsReceived: number;
  totalCreditsDistributed: number;
  totalCreditsReturned: number;
  fundTransferEnabled: boolean;
  withdrawalEnabled: boolean;
  hasTransactionPassword: boolean;
  blockedReason: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface AuthedRequest extends Request {
  user?: DbUserRow;
  tokenHash?: string;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, stored: string | null | undefined): boolean {
  if (!stored || !plain) return false;
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(plain, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyConstantTime(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function cleanText(input: unknown, maxLen = 180): string {
  return String(input ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress || '127.0.0.1').slice(0, 64);
}

export function sanitizeUser(
  row: DbUserRow & { created_by_username?: string | null; assigned_admin_username?: string | null }
): SafeUser {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    email: row.email,
    mobile: row.mobile,
    role: row.role,
    status: row.status,
    createdById: row.created_by_id,
    createdByUsername: row.created_by_username ?? null,
    assignedAdminId: row.assigned_admin_id,
    assignedAdminUsername: row.assigned_admin_username ?? null,
    virtualBalance: Number(row.virtual_balance || 0),
    totalCreditsReceived: Number(row.total_credits_received || 0),
    totalCreditsDistributed: Number(row.total_credits_distributed || 0),
    totalCreditsReturned: Number(row.total_credits_returned || 0),
    fundTransferEnabled: Boolean(row.fund_transfer_enabled),
    withdrawalEnabled: Boolean(row.withdrawal_enabled),
    hasTransactionPassword: Boolean(row.transaction_password_hash),
    blockedReason: row.blocked_reason || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at || null,
  };
}

export function createSession(db: Database.Database, userId: string, ip: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)'
  ).run(tokenHash, userId, now.toISOString(), expiresAt.toISOString(), ip);
  return token;
}

export function revokeUserSessions(
  db: Database.Database,
  userId: string,
  exceptTokenHash?: string
): void {
  if (exceptTokenHash) {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(
      userId,
      exceptTokenHash
    );
  } else {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  }
}

export function resolveSessionByToken(
  db: Database.Database,
  rawToken: string | undefined | null
): { user: DbUserRow; tokenHash: string } | null {
  if (!rawToken || rawToken.length < 16) return null;
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT u.*, s.expires_at AS session_expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (DbUserRow & { session_expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.session_expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { user: row, tokenHash };
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

export function attachSession(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const resolved = resolveSessionByToken(getDb(), token);
    if (resolved) {
      req.user = resolved.user;
      req.tokenHash = resolved.tokenHash;
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return;
  }
  if (req.user.status !== 'active') {
    revokeUserSessions(getDb(), req.user.id);
    res.status(403).json({
      ok: false,
      code: 'ACCOUNT_BLOCKED',
      error: req.user.blocked_reason || `Your account is currently ${req.user.status}.`,
    });
    return;
  }
  next();
}

export function requireAdminOrSuper(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.user || (req.user.role !== 'super_admin' && req.user.role !== 'admin')) {
      res.status(403).json({ ok: false, error: 'Administrator privileges required.' });
      return;
    }
    next();
  });
}

export function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'super_admin') {
      res.status(403).json({ ok: false, error: 'Super Admin privileges required.' });
      return;
    }
    next();
  });
}

export function getEnvSuperAdminPasscode(): string {
  return String(process.env.SUPER_ADMIN_PASSCODE || process.env.ADMIN_PASSCODE || '').trim();
}

export function isBootstrapRequired(db: Database.Database): boolean {
  const envPass = getEnvSuperAdminPasscode();
  if (envPass) return false;
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'super_admin'`)
    .get() as { cnt: number };
  return row.cnt === 0;
}

export function ensureEnvSuperAdminIfConfigured(db: Database.Database): void {
  const envPass = getEnvSuperAdminPasscode();
  if (!envPass) return;

  const existing = db
    .prepare(`SELECT id FROM users WHERE role = 'super_admin' LIMIT 1`)
    .get() as { id: string } | undefined;

  if (!existing) {
    const now = new Date().toISOString();
    const id = 'SADM-1000';
    db.prepare(
      `INSERT INTO users (
        id, username, full_name, email, mobile, role, status,
        password_hash, transaction_password_hash,
        created_by_id, assigned_admin_id, virtual_balance,
        fund_transfer_enabled, withdrawal_enabled, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'super_admin', 'active', ?, ?, ?, NULL, 0, 1, 1, ?, ?)`
    ).run(
      id,
      'superadmin',
      'SportZone Super Admin',
      'superadmin@sportzone.local',
      '+91 90000 00000',
      hashPassword(envPass),
      hashPassword(envPass),
      id,
      now,
      now
    );
  }
}

export function writeAuditLog(
  db: Database.Database,
  params: {
    actorId: string;
    actorUsername: string;
    actorRole: string;
    adminScopeId?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    targetLabel: string;
    details: string;
    metadata?: Record<string, unknown>;
    ip?: string;
  }
): void {
  db.prepare(
    `INSERT INTO audit_logs (
      id, actor_id, actor_username, actor_role, admin_scope_id,
      action, target_type, target_id, target_label, details, metadata_json, ip, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    genId('AUD'),
    params.actorId,
    params.actorUsername,
    params.actorRole,
    params.adminScopeId || null,
    params.action,
    params.targetType,
    params.targetId || null,
    params.targetLabel,
    params.details,
    params.metadata ? JSON.stringify(params.metadata) : null,
    params.ip || '127.0.0.1',
    new Date().toISOString()
  );
}

export function createNotification(
  db: Database.Database,
  userId: string,
  title: string,
  message: string,
  type = 'info'
): void {
  db.prepare(
    `INSERT INTO notifications (id, user_id, title, message, type, read, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(genId('NTF'), userId, title, message, type, new Date().toISOString());
}

export function executeIdempotent<T>(
  db: Database.Database,
  actorId: string,
  route: string,
  idempotencyKey: string | undefined | null,
  operation: () => T
): { result: T; replayed: boolean } {
  const cleanKey = cleanText(idempotencyKey || '', 120);

  const runTx = db.transaction(() => {
    if (cleanKey) {
      const existing = db
        .prepare('SELECT actor_id, route, response_json FROM idempotency_keys WHERE key = ?')
        .get(cleanKey) as { actor_id: string; route: string; response_json: string } | undefined;

      if (existing) {
        return {
          result: JSON.parse(existing.response_json) as T,
          replayed: true,
        };
      }
    }

    const result = operation();

    if (cleanKey) {
      db.prepare(
        'INSERT INTO idempotency_keys (key, actor_id, route, response_json, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(cleanKey, actorId, route, JSON.stringify(result), new Date().toISOString());
    }

    return { result, replayed: false };
  });

  return runTx();
}
