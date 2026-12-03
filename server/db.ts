import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface PlatformSettings {
  platformName: string;
  announcementText: string;
  welcomeBonusCoins: number;
  allowSelfRegistration: boolean;
  fundTransferGlobalEnabled: boolean;
  requireTransactionPassword: boolean;
  minTransferAmount: number;
  maxTransferAmount: number;
  dailyTransferLimit: number;
  withdrawalGlobalEnabled: boolean;
  minWithdrawalAmount: number;
  maxWithdrawalAmount: number;
  dailyWithdrawalLimit: number;
  buttonValues: Array<{ label: string; value: number }>;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformName: 'SPORTZONE',
  announcementText: 'Newly Launched Matka Market In Our Exchange',
  welcomeBonusCoins: 2500,
  allowSelfRegistration: true,
  fundTransferGlobalEnabled: true,
  requireTransactionPassword: false,
  minTransferAmount: 10,
  maxTransferAmount: 100000,
  dailyTransferLimit: 250000,
  withdrawalGlobalEnabled: true,
  minWithdrawalAmount: 100,
  maxWithdrawalAmount: 50000,
  dailyWithdrawalLimit: 100000,
  buttonValues: [
    { label: '100', value: 100 },
    { label: '250', value: 250 },
    { label: '500', value: 500 },
    { label: '1K', value: 1000 },
    { label: '2.5K', value: 2500 },
    { label: '5K', value: 5000 },
  ],
};

let dbInstance: Database.Database | null = null;

export function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function genId(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export function getDbPath(): string {
  if (process.env.DATABASE_PATH) {
    return path.resolve(process.env.DATABASE_PATH);
  }
  return path.resolve(process.cwd(), 'server', 'data', 'sportzone.db');
}

export function runMigrations(db: Database.Database): string[] {
  const migrationsDir = path.resolve(process.cwd(), 'server', 'migrations');
  if (!fs.existsSync(migrationsDir)) return [];

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db.prepare('SELECT version FROM schema_migrations').all() as Array<{ version: string }>;
  const appliedSet = new Set(appliedRows.map((r) => r.version));

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const newlyApplied: string[] = [];
  for (const file of files) {
    if (appliedSet.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const applyMigration = db.transaction(() => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
        file,
        new Date().toISOString()
      );
    });
    applyMigration();
    newlyApplied.push(file);
  }

  return newlyApplied;
}

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  const dbPath = getDbPath();
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  runMigrations(db);

  // Ensure default settings row exists
  const existingSettings = db
    .prepare('SELECT value_json FROM platform_settings WHERE key = ?')
    .get('global') as { value_json: string } | undefined;

  if (!existingSettings) {
    db.prepare('INSERT INTO platform_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'global',
      JSON.stringify(DEFAULT_PLATFORM_SETTINGS),
      new Date().toISOString()
    );
  }

  dbInstance = db;
  return db;
}

export function closeDbForTests(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function getPlatformSettings(db: Database.Database): PlatformSettings {
  const row = db
    .prepare('SELECT value_json FROM platform_settings WHERE key = ?')
    .get('global') as { value_json: string } | undefined;
  if (!row) return { ...DEFAULT_PLATFORM_SETTINGS };
  try {
    return { ...DEFAULT_PLATFORM_SETTINGS, ...JSON.parse(row.value_json) };
  } catch {
    return { ...DEFAULT_PLATFORM_SETTINGS };
  }
}

export function savePlatformSettings(
  db: Database.Database,
  updates: Partial<PlatformSettings>
): PlatformSettings {
  const current = getPlatformSettings(db);
  const next: PlatformSettings = { ...current, ...updates };
  db.prepare(
    'INSERT INTO platform_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
  ).run('global', JSON.stringify(next), new Date().toISOString());
  return next;
}

export interface DateBounds {
  fromIso: string | null;
  toIso: string | null;
}

export function resolveDateBounds(
  preset?: string,
  dateFrom?: string,
  dateTo?: string
): DateBounds {
  const now = new Date();
  const startOfUtcDay = (d: Date) =>
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  const endOfUtcDay = (d: Date) =>
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));

  const p = String(preset || '').toLowerCase();
  if (p === 'today') {
    return {
      fromIso: startOfUtcDay(now).toISOString(),
      toIso: endOfUtcDay(now).toISOString(),
    };
  }
  if (p === 'yesterday') {
    const y = new Date(now.getTime() - 86400000);
    return {
      fromIso: startOfUtcDay(y).toISOString(),
      toIso: endOfUtcDay(y).toISOString(),
    };
  }
  if (p === 'last7days' || p === '7d') {
    const start = new Date(now.getTime() - 6 * 86400000);
    return {
      fromIso: startOfUtcDay(start).toISOString(),
      toIso: endOfUtcDay(now).toISOString(),
    };
  }
  if (p === 'thismonth' || p === 'month') {
    const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    return {
      fromIso: first.toISOString(),
      toIso: endOfUtcDay(now).toISOString(),
    };
  }

  let fromIso: string | null = null;
  let toIso: string | null = null;
  if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(String(dateFrom))) {
    fromIso = `${dateFrom}T00:00:00.000Z`;
  }
  if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(String(dateTo))) {
    toIso = `${dateTo}T23:59:59.999Z`;
  }
  return { fromIso, toIso };
}

export interface ReconciliationResult {
  balanced: boolean;
  checkedAt: string;
  negativeBalanceCount: number;
  adminDiscrepancies: Array<{
    adminId: string;
    username: string;
    storedBalance: number;
    ledgerBalance: number;
    difference: number;
  }>;
  totals: {
    totalCreditsAllocated: number;
    totalCreditsDistributed: number;
    totalCreditsReturned: number;
    totalRemainingAdminCredits: number;
    totalUserWalletBalances: number;
  };
}

export function reconcileBalances(db: Database.Database): ReconciliationResult {
  const negRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM users WHERE virtual_balance < 0')
    .get() as { cnt: number };

  const admins = db
    .prepare(
      `SELECT id, username, virtual_balance, total_credits_received, total_credits_distributed, total_credits_returned
       FROM users WHERE role = 'admin'`
    )
    .all() as Array<{
    id: string;
    username: string;
    virtual_balance: number;
    total_credits_received: number;
    total_credits_distributed: number;
    total_credits_returned: number;
  }>;

  const discrepancies: ReconciliationResult['adminDiscrepancies'] = [];
  let totalCreditsAllocated = 0;
  let totalCreditsDistributed = 0;
  let totalCreditsReturned = 0;
  let totalRemainingAdminCredits = 0;

  for (const adm of admins) {
    totalCreditsAllocated = round2(totalCreditsAllocated + Number(adm.total_credits_received || 0));
    totalCreditsDistributed = round2(totalCreditsDistributed + Number(adm.total_credits_distributed || 0));
    totalCreditsReturned = round2(totalCreditsReturned + Number(adm.total_credits_returned || 0));
    totalRemainingAdminCredits = round2(totalRemainingAdminCredits + Number(adm.virtual_balance || 0));

    const lastLedger = db
      .prepare(
        `SELECT updated_balance FROM admin_credit_ledger WHERE admin_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1`
      )
      .get(adm.id) as { updated_balance: number } | undefined;

    const ledgerBalance = lastLedger ? round2(lastLedger.updated_balance) : 0;
    const storedBalance = round2(adm.virtual_balance);
    const diff = round2(storedBalance - ledgerBalance);
    if (Math.abs(diff) > 0.01) {
      discrepancies.push({
        adminId: adm.id,
        username: adm.username,
        storedBalance,
        ledgerBalance,
        difference: diff,
      });
    }
  }

  const userWalletRow = db
    .prepare(`SELECT COALESCE(SUM(virtual_balance), 0) AS total FROM users WHERE role = 'user'`)
    .get() as { total: number };

  return {
    balanced: negRow.cnt === 0 && discrepancies.length === 0,
    checkedAt: new Date().toISOString(),
    negativeBalanceCount: negRow.cnt,
    adminDiscrepancies: discrepancies,
    totals: {
      totalCreditsAllocated,
      totalCreditsDistributed,
      totalCreditsReturned,
      totalRemainingAdminCredits,
      totalUserWalletBalances: round2(userWalletRow.total || 0),
    },
  };
}
