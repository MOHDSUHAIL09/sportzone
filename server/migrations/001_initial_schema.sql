-- SportZone Migration 001: Complete Admin Hierarchy, Credit Ledger, Accounting, Bets & Settlements

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  mobile TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'user')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended', 'blocked')),
  password_hash TEXT NOT NULL,
  transaction_password_hash TEXT,
  created_by_id TEXT REFERENCES users(id),
  assigned_admin_id TEXT REFERENCES users(id),
  virtual_balance REAL NOT NULL DEFAULT 0 CHECK (virtual_balance >= 0),
  total_credits_received REAL NOT NULL DEFAULT 0 CHECK (total_credits_received >= 0),
  total_credits_distributed REAL NOT NULL DEFAULT 0 CHECK (total_credits_distributed >= 0),
  total_credits_returned REAL NOT NULL DEFAULT 0 CHECK (total_credits_returned >= 0),
  fund_transfer_enabled INTEGER NOT NULL DEFAULT 1,
  withdrawal_enabled INTEGER NOT NULL DEFAULT 1,
  blocked_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);
CREATE INDEX IF NOT EXISTS idx_users_created_by ON users(created_by_id);
CREATE INDEX IF NOT EXISTS idx_users_assigned_admin ON users(assigned_admin_id);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  ip TEXT
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS user_reassignments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  previous_admin_id TEXT REFERENCES users(id),
  new_admin_id TEXT NOT NULL REFERENCES users(id),
  transferred_by_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_reassignments_user ON user_reassignments(user_id, created_at);

CREATE TABLE IF NOT EXISTS admin_credit_ledger (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  admin_id TEXT NOT NULL REFERENCES users(id),
  counterparty_id TEXT REFERENCES users(id),
  counterparty_username TEXT,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('allocation', 'distribution', 'return_from_user', 'return_to_super_admin', 'reversal')),
  amount REAL NOT NULL CHECK (amount > 0),
  previous_balance REAL NOT NULL,
  updated_balance REAL NOT NULL CHECK (updated_balance >= 0),
  description TEXT NOT NULL,
  responsible_account_id TEXT NOT NULL REFERENCES users(id),
  responsible_username TEXT NOT NULL,
  reversed_ledger_id TEXT REFERENCES admin_credit_ledger(id),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_acl_admin_date ON admin_credit_ledger(admin_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_acl_type_date ON admin_credit_ledger(entry_type, created_at DESC);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id),
  username TEXT NOT NULL,
  admin_scope_id TEXT REFERENCES users(id),
  sender_id TEXT NOT NULL,
  sender_username TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  receiver_username TEXT NOT NULL,
  type TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  credit REAL NOT NULL DEFAULT 0 CHECK (credit >= 0),
  debit REAL NOT NULL DEFAULT 0 CHECK (debit >= 0),
  opening_balance REAL NOT NULL,
  closing_balance REAL NOT NULL CHECK (closing_balance >= 0),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'reversed', 'pending', 'failed')),
  reversed_transaction_id TEXT REFERENCES transactions(id),
  created_by_id TEXT NOT NULL,
  created_by_username TEXT NOT NULL,
  remarks TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tx_admin_scope ON transactions(admin_scope_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tx_type_status ON transactions(type, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tx_created_at ON transactions(created_at DESC);

CREATE TABLE IF NOT EXISTS transfers (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id),
  sender_username TEXT NOT NULL,
  receiver_id TEXT NOT NULL REFERENCES users(id),
  receiver_username TEXT NOT NULL,
  admin_scope_id TEXT REFERENCES users(id),
  initiated_by TEXT NOT NULL,
  initiated_by_id TEXT NOT NULL,
  initiated_by_username TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  sender_opening_balance REAL NOT NULL,
  sender_closing_balance REAL NOT NULL CHECK (sender_closing_balance >= 0),
  receiver_opening_balance REAL NOT NULL,
  receiver_closing_balance REAL NOT NULL CHECK (receiver_closing_balance >= 0),
  status TEXT NOT NULL DEFAULT 'completed',
  remarks TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transfers_date ON transfers(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transfers_scope ON transfers(admin_scope_id, created_at DESC);

CREATE TABLE IF NOT EXISTS match_settlements (
  id TEXT PRIMARY KEY,
  fixture_id TEXT NOT NULL,
  event_name TEXT NOT NULL,
  sport TEXT NOT NULL DEFAULT 'cricket',
  winning_selection TEXT,
  outcome_type TEXT NOT NULL DEFAULT 'normal' CHECK (outcome_type IN ('normal', 'cancelled', 'abandoned', 'void')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'void')),
  total_bets INTEGER NOT NULL DEFAULT 0,
  won_bets INTEGER NOT NULL DEFAULT 0,
  lost_bets INTEGER NOT NULL DEFAULT 0,
  refunded_bets INTEGER NOT NULL DEFAULT 0,
  total_stake REAL NOT NULL DEFAULT 0,
  total_payout REAL NOT NULL DEFAULT 0,
  settled_by_id TEXT,
  settled_by_username TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  settled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_settlements_fixture ON match_settlements(fixture_id, status);
CREATE INDEX IF NOT EXISTS idx_settlements_status_date ON match_settlements(status, created_at DESC);

CREATE TABLE IF NOT EXISTS demo_bets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  username TEXT NOT NULL,
  assigned_admin_id TEXT REFERENCES users(id),
  fixture_id TEXT NOT NULL,
  event_name TEXT NOT NULL,
  sport TEXT NOT NULL DEFAULT 'cricket',
  market_name TEXT NOT NULL,
  selection TEXT NOT NULL,
  side TEXT NOT NULL,
  odds REAL NOT NULL,
  stake REAL NOT NULL CHECK (stake > 0),
  liability REAL NOT NULL CHECK (liability >= 0),
  potential_profit REAL NOT NULL DEFAULT 0,
  payout REAL NOT NULL DEFAULT 0,
  net_pl REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'matched', 'won', 'lost', 'cancelled', 'refunded', 'void')),
  settlement_id TEXT REFERENCES match_settlements(id),
  settled_reason TEXT,
  placed_at TEXT NOT NULL,
  settled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_bets_user_date ON demo_bets(user_id, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_bets_admin_status ON demo_bets(assigned_admin_id, status, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_bets_fixture_status ON demo_bets(fixture_id, status);

CREATE TABLE IF NOT EXISTS casino_results (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  username TEXT NOT NULL,
  assigned_admin_id TEXT REFERENCES users(id),
  game_name TEXT NOT NULL,
  round_id TEXT NOT NULL,
  recorded_result TEXT NOT NULL,
  stake REAL NOT NULL DEFAULT 0,
  net_coins REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  played_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_casino_admin_date ON casino_results(assigned_admin_id, played_at DESC);

CREATE TABLE IF NOT EXISTS simulated_withdrawals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  username TEXT NOT NULL,
  assigned_admin_id TEXT REFERENCES users(id),
  amount REAL NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  remarks TEXT NOT NULL,
  admin_remarks TEXT,
  reviewed_by TEXT,
  created_at TEXT NOT NULL,
  reviewed_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_username TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  admin_scope_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  target_label TEXT NOT NULL,
  details TEXT NOT NULL,
  metadata_json TEXT,
  ip TEXT NOT NULL DEFAULT '127.0.0.1',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_date ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_scope ON audit_logs(admin_scope_id, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read, created_at DESC);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  route TEXT NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS platform_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
