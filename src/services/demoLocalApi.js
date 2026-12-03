/**
 * Pure Client-Side Browser Demo Store (localStorage)
 * Powers Login, Super Admin / Admin / User Hierarchy, Virtual Credit Allocation,
 * Transfers, Statements, Match Settlement Persistence, and Dynamic Reports
 * completely in-browser with zero backend server required.
 */

const STORE_KEY = 'sportzone_demo_platform_store_v2';
const INIT_FLAG_KEY = 'sportzone_demo_initialized_v2';
const SESSION_KEY = 'sportzone_demo_active_session_v2';

const DEFAULT_SETTINGS = {
  fundTransferGlobalEnabled: true,
  minTransferAmount: 50,
  maxTransferAmount: 100000,
  dailyTransferLimit: 250000,
  requireTransactionPassword: false,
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
  welcomeBonusCoins: 2500,
  announcementText: 'Newly Launched Matka Market In Our Exchange',
  allowSelfRegistration: false,
  platformName: 'SPORTZONE',
};

const DEFAULT_ADMIN_SEED = [
  {
    id: 'ADM-0001',
    username: 'admin01',
    fullName: 'Admin 01',
    email: 'admin01@sportzone.demo',
    mobile: '+91 90000 00101',
    allocated: 10000,
    createdDaysAgo: 6,
    users: [
      { id: 'USR-0101', username: 'user0101', fullName: 'User 0101', initialBalance: 2000, createdDaysAgo: 5 },
    ],
  },
  {
    id: 'ADM-0002',
    username: 'admin02',
    fullName: 'Admin 02',
    email: 'admin02@sportzone.demo',
    mobile: '+91 90000 00102',
    allocated: 50000,
    createdDaysAgo: 5,
    users: [
      { id: 'USR-0201', username: 'user0201', fullName: 'User 0201', initialBalance: 5000, createdDaysAgo: 5 },
      { id: 'USR-0202', username: 'user0202', fullName: 'User 0202', initialBalance: 5000, createdDaysAgo: 4 },
      { id: 'USR-0203', username: 'user0203', fullName: 'User 0203', initialBalance: 5000, createdDaysAgo: 4 },
      { id: 'USR-0204', username: 'user0204', fullName: 'User 0204', initialBalance: 5000, createdDaysAgo: 3 },
      { id: 'USR-0205', username: 'user0205', fullName: 'User 0205', initialBalance: 5000, createdDaysAgo: 2 },
    ],
  },
  {
    id: 'ADM-0003',
    username: 'admin03',
    fullName: 'Admin 03',
    email: 'admin03@sportzone.demo',
    mobile: '+91 90000 00103',
    allocated: 30000,
    createdDaysAgo: 4,
    users: [
      { id: 'USR-0301', username: 'user0301', fullName: 'User 0301', initialBalance: 5000, createdDaysAgo: 4 },
      { id: 'USR-0302', username: 'user0302', fullName: 'User 0302', initialBalance: 5000, createdDaysAgo: 3 },
      { id: 'USR-0303', username: 'user0303', fullName: 'User 0303', initialBalance: 5000, createdDaysAgo: 2 },
    ],
  },
  {
    id: 'ADM-0004',
    username: 'admin04',
    fullName: 'Admin 04',
    email: 'admin04@sportzone.demo',
    mobile: '+91 90000 00104',
    allocated: 20000,
    createdDaysAgo: 3,
    users: [
      { id: 'USR-0401', username: 'user0401', fullName: 'User 0401', initialBalance: 5000, createdDaysAgo: 3 },
      { id: 'USR-0402', username: 'user0402', fullName: 'User 0402', initialBalance: 5000, createdDaysAgo: 1 },
    ],
  },
  {
    id: 'ADM-0005',
    username: 'admin05',
    fullName: 'Admin 05',
    email: 'admin05@sportzone.demo',
    mobile: '+91 90000 00105',
    allocated: 40000,
    createdDaysAgo: 2,
    users: [
      { id: 'USR-0501', username: 'user0501', fullName: 'User 0501', initialBalance: 5000, createdDaysAgo: 2 },
      { id: 'USR-0502', username: 'user0502', fullName: 'User 0502', initialBalance: 5000, createdDaysAgo: 1 },
      { id: 'USR-0503', username: 'user0503', fullName: 'User 0503', initialBalance: 5000, createdDaysAgo: 1 },
      { id: 'USR-0504', username: 'user0504', fullName: 'User 0504', initialBalance: 5000, createdDaysAgo: 0 },
    ],
  },
];

function daysAgoIso(days, hoursOffset = 0, minsOffset = 0) {
  return new Date(
    Date.now() - days * 86_400_000 - hoursOffset * 3_600_000 - minsOffset * 60_000
  ).toISOString();
}

function genId(prefix) {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).slice(-4).toUpperCase()}${rand}`;
}

function cleanText(val, maxLen = 160) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function parsePositiveAmount(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

function roundMoney(val) {
  return Number(Number(val || 0).toFixed(2));
}

function getTodayUtcDate() {
  return new Date().toISOString().slice(0, 10);
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    email: u.email,
    mobile: u.mobile,
    role: u.role,
    status: u.status,
    blockReason: u.blockReason || null,
    parentAdminId: u.parentAdminId || null,
    parentAdminUsername: u.parentAdminUsername || null,
    createdBy: u.createdBy || null,
    createdByUsername: u.createdByUsername || null,
    virtualBalance: roundMoney(u.virtualBalance),
    fundTransferEnabled: u.fundTransferEnabled !== false,
    withdrawalEnabled: u.withdrawalEnabled !== false,
    hasTransactionPassword: Boolean(u.transactionPassword),
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt || null,
  };
}

function buildInitialState() {
  const superAdmin = {
    id: 'SUP-0001',
    username: 'superadmin',
    fullName: 'Super Administrator',
    email: 'superadmin@sportzone.demo',
    mobile: '+91 90000 00000',
    role: 'superadmin',
    status: 'active',
    blockReason: null,
    parentAdminId: null,
    parentAdminUsername: null,
    createdBy: null,
    createdByUsername: 'SYSTEM',
    virtualBalance: 0,
    fundTransferEnabled: true,
    withdrawalEnabled: true,
    password: 'Super@123',
    transactionPassword: '',
    createdAt: daysAgoIso(6, 10),
    lastLoginAt: null,
  };

  const users = [superAdmin];
  const transactions = [];
  const activityLogs = [
    {
      id: 'LOG-1001',
      actorId: superAdmin.id,
      actorUsername: superAdmin.username,
      actorRole: 'superadmin',
      action: 'SYSTEM_INITIALIZED',
      targetType: 'settings',
      targetId: 'global',
      targetLabel: 'SportZone Virtual Credit Hierarchy',
      details:
        'Initialized 1 Super Admin, 5 Admins, and 15 Users with 150,000 non-redeemable virtual demo credits.',
      ip: 'local',
      createdAt: daysAgoIso(6, 10),
    },
  ];

  let txSeq = 1001;
  let logSeq = 1002;

  DEFAULT_ADMIN_SEED.forEach((admCfg, aIdx) => {
    const allocTime = daysAgoIso(admCfg.createdDaysAgo, 8, aIdx * 5);
    let adminRunningBalance = admCfg.allocated;

    // 1. Super Admin -> Admin initial virtual credit allocation
    transactions.push({
      id: `TXN-${txSeq++}`,
      userId: admCfg.id,
      username: admCfg.username,
      userRole: 'admin',
      parentAdminId: null,
      senderId: superAdmin.id,
      senderUsername: superAdmin.username,
      receiverId: admCfg.id,
      receiverUsername: admCfg.username,
      type: 'superadmin_allocation',
      amount: admCfg.allocated,
      credit: admCfg.allocated,
      debit: 0,
      openingBalance: 0,
      closingBalance: admCfg.allocated,
      status: 'completed',
      remarks: `Initial virtual demo credit allocation from ${superAdmin.username}`,
      actorId: superAdmin.id,
      actorUsername: superAdmin.username,
      createdAt: allocTime,
    });

    activityLogs.push({
      id: `LOG-${logSeq++}`,
      actorId: superAdmin.id,
      actorUsername: superAdmin.username,
      actorRole: 'superadmin',
      action: 'ADMIN_ALLOCATED',
      targetType: 'wallet',
      targetId: admCfg.id,
      targetLabel: admCfg.username,
      details: `Allocated ${admCfg.allocated.toLocaleString()} non-redeemable virtual credits to ${admCfg.username}.`,
      ip: 'local',
      createdAt: allocTime,
    });

    // 2. Create assigned users & distribute credits from this Admin's pool
    const userObjects = [];
    admCfg.users.forEach((uCfg, uIdx) => {
      const distTime = daysAgoIso(uCfg.createdDaysAgo, 5 - (uIdx % 4), uIdx * 7);
      const adminOpen = adminRunningBalance;
      const adminClose = roundMoney(adminOpen - uCfg.initialBalance);
      adminRunningBalance = adminClose;

      userObjects.push({
        id: uCfg.id,
        username: uCfg.username,
        fullName: uCfg.fullName,
        email: `${uCfg.username}@sportzone.demo`,
        mobile: `+91 98${String(aIdx + 1).padStart(2, '0')}0 00${String(uIdx + 1).padStart(3, '0')}`,
        role: 'user',
        status: 'active',
        blockReason: null,
        parentAdminId: admCfg.id,
        parentAdminUsername: admCfg.username,
        createdBy: admCfg.id,
        createdByUsername: admCfg.username,
        virtualBalance: uCfg.initialBalance,
        fundTransferEnabled: true,
        withdrawalEnabled: true,
        password: 'User@123',
        transactionPassword: '',
        createdAt: distTime,
        lastLoginAt: null,
      });

      // Debit on Admin's ledger (credit distributed to user)
      transactions.push({
        id: `TXN-${txSeq++}`,
        userId: admCfg.id,
        username: admCfg.username,
        userRole: 'admin',
        parentAdminId: null,
        senderId: admCfg.id,
        senderUsername: admCfg.username,
        receiverId: uCfg.id,
        receiverUsername: uCfg.username,
        type: 'admin_distribution',
        amount: uCfg.initialBalance,
        credit: 0,
        debit: uCfg.initialBalance,
        openingBalance: adminOpen,
        closingBalance: adminClose,
        status: 'completed',
        remarks: `Distributed initial virtual demo credits to ${uCfg.username}`,
        actorId: admCfg.id,
        actorUsername: admCfg.username,
        createdAt: distTime,
      });

      // Credit on User's ledger
      transactions.push({
        id: `TXN-${txSeq++}`,
        userId: uCfg.id,
        username: uCfg.username,
        userRole: 'user',
        parentAdminId: admCfg.id,
        senderId: admCfg.id,
        senderUsername: admCfg.username,
        receiverId: uCfg.id,
        receiverUsername: uCfg.username,
        type: 'admin_credit',
        amount: uCfg.initialBalance,
        credit: uCfg.initialBalance,
        debit: 0,
        openingBalance: 0,
        closingBalance: uCfg.initialBalance,
        status: 'completed',
        remarks: `Initial virtual demo credits assigned by ${admCfg.username}`,
        actorId: admCfg.id,
        actorUsername: admCfg.username,
        createdAt: distTime,
      });
    });

    // Add Admin account with exact remaining balance (allocated - distributed)
    users.push({
      id: admCfg.id,
      username: admCfg.username,
      fullName: admCfg.fullName,
      email: admCfg.email,
      mobile: admCfg.mobile,
      role: 'admin',
      status: 'active',
      blockReason: null,
      parentAdminId: null,
      parentAdminUsername: null,
      createdBy: superAdmin.id,
      createdByUsername: superAdmin.username,
      virtualBalance: adminRunningBalance,
      fundTransferEnabled: true,
      withdrawalEnabled: true,
      password: 'Admin@123',
      transactionPassword: '',
      createdAt: allocTime,
      lastLoginAt: null,
    });

    userObjects.forEach((uo) => users.push(uo));
  });

  // Sort newest first for display
  transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  activityLogs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const notifications = [
    {
      id: 'NTF-1001',
      userId: superAdmin.id,
      category: 'system',
      title: 'Super Admin Console Ready',
      message: '5 Admins and 15 Users initialized with 150,000 non-redeemable virtual demo credits.',
      read: false,
      createdAt: daysAgoIso(0, 1),
    },
  ];

  return {
    version: 2,
    adminClaimed: true,
    users,
    transactions,
    transfers: [],
    withdrawals: [],
    bets: [],
    settlements: [],
    casinoResults: [],
    notifications,
    activityLogs,
    settings: { ...DEFAULT_SETTINGS },
  };
}

function saveStore(state) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    localStorage.setItem(INIT_FLAG_KEY, 'true');
  } catch {
    // ignore quota errors
  }
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
        return {
          version: 2,
          adminClaimed: true,
          ...parsed,
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
          users: parsed.users,
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
          transfers: Array.isArray(parsed.transfers) ? parsed.transfers : [],
          withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
          bets: Array.isArray(parsed.bets) ? parsed.bets : [],
          settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
          casinoResults: Array.isArray(parsed.casinoResults) ? parsed.casinoResults : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
          activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
        };
      }
    }
  } catch {
    // ignore parse errors
  }
  const initial = buildInitialState();
  saveStore(initial);
  return initial;
}

function readSessionUserId() {
  try {
    return localStorage.getItem(SESSION_KEY) || null;
  } catch {
    return null;
  }
}

function writeSessionUserId(userId) {
  try {
    if (userId) localStorage.setItem(SESSION_KEY, userId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function pushActivity(state, entry) {
  state.activityLogs.unshift({
    id: genId('LOG'),
    ip: 'local',
    createdAt: new Date().toISOString(),
    ...entry,
  });
  state.activityLogs = state.activityLogs.slice(0, 300);
}

function pushNotif(state, entry) {
  state.notifications.unshift({
    id: genId('NTF'),
    read: false,
    createdAt: new Date().toISOString(),
    ...entry,
  });
  state.notifications = state.notifications.slice(0, 150);
}

function apiError(status, message, code = '') {
  const err = new Error(message);
  err.response = {
    status,
    data: { ok: false, error: message, ...(code ? { code } : {}) },
  };
  return err;
}

function paginate(items, params = {}, defaultLimit = 20) {
  const page = Math.max(1, parseInt(String(params.page || '1'), 10) || 1);
  const limit = Math.min(200, Math.max(5, parseInt(String(params.limit || defaultLimit), 10) || defaultLimit));
  const total = items.length;
  return {
    items: items.slice((page - 1) * limit, page * limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

function filterByDateRange(items, from, to, field = 'createdAt') {
  return items.filter((item) => {
    const val = String(item[field] || '');
    const day = val.slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });
}

function getCurrentUser(state) {
  const uid = readSessionUserId();
  if (!uid) return null;
  return state.users.find((u) => u.id === uid) || null;
}

function getAdminActor(state) {
  const curr = getCurrentUser(state);
  if (curr && (curr.role === 'superadmin' || curr.role === 'admin')) return curr;
  return (
    state.users.find((u) => u.role === 'superadmin') ||
    state.users.find((u) => u.role === 'admin') ||
    state.users[0]
  );
}

function isSuperAdminRole(actor) {
  return actor?.role === 'superadmin';
}

function getScopedUserIdsForAdmin(state, actor) {
  if (isSuperAdminRole(actor)) {
    return new Set(state.users.map((u) => u.id));
  }
  const ids = new Set([actor.id]);
  state.users.forEach((u) => {
    if (u.role === 'user' && u.parentAdminId === actor.id) {
      ids.add(u.id);
    }
  });
  return ids;
}

function canActorManageTarget(actor, target) {
  if (!actor || !target) return false;
  if (actor.role === 'superadmin') return true;
  if (actor.role === 'admin') {
    return target.role === 'user' && target.parentAdminId === actor.id;
  }
  return false;
}

/**
 * Dynamically calculate credit stats for a specific Admin from transactions + stored balances.
 */
function computeAdminCreditStats(state, adminUser) {
  const adminTx = state.transactions.filter((t) => t.userId === adminUser.id);
  const receivedRaw = adminTx
    .filter((t) => t.type === 'superadmin_allocation')
    .reduce((s, t) => s + Number(t.credit || 0), 0);
  const deductedRaw = adminTx
    .filter((t) => t.type === 'superadmin_deduction')
    .reduce((s, t) => s + Number(t.debit || 0), 0);
  const distributedRaw = adminTx
    .filter((t) => t.type === 'admin_distribution')
    .reduce((s, t) => s + Number(t.debit || 0), 0);
  const reclaimedRaw = adminTx
    .filter((t) => t.type === 'admin_reclaim')
    .reduce((s, t) => s + Number(t.credit || 0), 0);

  return {
    receivedCredits: roundMoney(Math.max(0, receivedRaw - deductedRaw)),
    distributedCredits: roundMoney(Math.max(0, distributedRaw - reclaimedRaw)),
    remainingCredits: roundMoney(adminUser.virtualBalance),
  };
}

function classifyReportCategory(tx) {
  const type = String(tx?.type || '');
  if (type === 'superadmin_allocation' || type === 'superadmin_deduction') {
    return 'superadmin_to_admin';
  }
  if (type === 'admin_credit' || type === 'admin_debit') {
    return 'admin_to_user';
  }
  if (type === 'admin_distribution' || type === 'admin_reclaim') {
    return 'admin_mirror';
  }
  return 'user_activity';
}

/**
 * Build dynamic hierarchy & complete report per Admin.
 */
function buildAdminHierarchy(state, adminsList) {
  return adminsList.map((admin) => {
    const creditStats = computeAdminCreditStats(state, admin);
    const assignedUsers = state.users
      .filter((u) => u.role === 'user' && u.parentAdminId === admin.id)
      .sort((a, b) => a.username.localeCompare(b.username));

    const assignedIds = new Set(assignedUsers.map((u) => u.id));
    const scopeIds = new Set([admin.id, ...assignedIds]);

    const scopedTransactions = state.transactions.filter((t) => scopeIds.has(t.userId));
    const superAdminTransactions = scopedTransactions.filter(
      (t) => t.userId === admin.id && classifyReportCategory(t) === 'superadmin_to_admin'
    );
    const adminToUserTransactions = scopedTransactions.filter(
      (t) => assignedIds.has(t.userId) && classifyReportCategory(t) === 'admin_to_user'
    );
    const userActivityTransactions = scopedTransactions.filter(
      (t) => assignedIds.has(t.userId) && classifyReportCategory(t) === 'user_activity'
    );

    const scopedBets = state.bets.filter((b) => assignedIds.has(b.userId));
    const scopedSettlements = state.settlements.filter((s) => assignedIds.has(s.userId));

    const userReports = assignedUsers.map((u) => {
      const uTx = state.transactions.filter((t) => t.userId === u.id);
      const uBets = state.bets.filter((b) => b.userId === u.id);
      const creditsReceived = roundMoney(
        uTx.filter((t) => t.type === 'admin_credit').reduce((s, t) => s + Number(t.credit || 0), 0) -
          uTx.filter((t) => t.type === 'admin_debit').reduce((s, t) => s + Number(t.debit || 0), 0)
      );
      const wonBets = uBets.filter((b) => b.status === 'won').length;
      const lostBets = uBets.filter((b) => b.status === 'lost').length;
      const voidBets = uBets.filter((b) => b.status === 'void').length;
      const openBets = uBets.filter((b) => !['won', 'lost', 'void'].includes(b.status)).length;
      const totalStaked = roundMoney(uBets.reduce((s, b) => s + Number(b.stake || 0), 0));
      const totalPayout = roundMoney(
        uTx
          .filter((t) => t.type === 'bet_win' || t.type === 'bet_void_refund' || t.type === 'bet_settlement_return')
          .reduce((s, t) => s + Number(t.credit || 0), 0)
      );
      const totalWagered = roundMoney(
        uTx.filter((t) => t.type === 'bet_stake').reduce((s, t) => s + Number(t.debit || 0), 0)
      );
      return {
        ...sanitizeUser(u),
        creditsReceived,
        totalBets: uBets.length,
        openBets,
        wonBets,
        lostBets,
        voidBets,
        totalStaked,
        netBetPL: roundMoney(totalPayout - totalWagered),
        transactionsCount: uTx.length,
      };
    });

    const totalUserWallet = roundMoney(assignedUsers.reduce((s, u) => s + Number(u.virtualBalance || 0), 0));
    const activeUsers = assignedUsers.filter((u) => u.status === 'active').length;
    const blockedUsers = assignedUsers.filter((u) => u.status === 'blocked').length;
    const wonBets = scopedBets.filter((b) => b.status === 'won').length;
    const lostBets = scopedBets.filter((b) => b.status === 'lost').length;
    const voidBets = scopedBets.filter((b) => b.status === 'void').length;
    const settledBets = wonBets + lostBets + voidBets;
    const openBets = scopedBets.length - settledBets;
    const totalStaked = roundMoney(scopedBets.reduce((s, b) => s + Number(b.stake || 0), 0));
    const netUserPL = roundMoney(userReports.reduce((s, r) => s + r.netBetPL, 0));

    return {
      admin: sanitizeUser(admin),
      ...creditStats,
      userCount: assignedUsers.length,
      totalUserWallet,
      users: userReports,
      superAdminTransactions: superAdminTransactions.slice(0, 50),
      adminToUserTransactions: adminToUserTransactions.slice(0, 50),
      userActivityTransactions: userActivityTransactions.slice(0, 50),
      settlements: scopedSettlements.slice(0, 40),
      report: {
        userCount: assignedUsers.length,
        activeUsers,
        blockedUsers,
        totalUserWallet,
        totalBets: scopedBets.length,
        openBets,
        settledBets,
        wonBets,
        lostBets,
        voidBets,
        totalStaked,
        netUserPL,
        transactionCount: scopedTransactions.length,
      },
    };
  });
}

export async function dispatchLocalApi(methodRaw, urlRaw, body = {}, params = {}) {
  const method = String(methodRaw || 'GET').toUpperCase();
  const [rawPath, queryStr] = String(urlRaw || '').split('?');
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

  const mergedParams = { ...(params || {}) };
  if (queryStr) {
    const sp = new URLSearchParams(queryStr);
    for (const [k, v] of sp.entries()) {
      if (mergedParams[k] === undefined) mergedParams[k] = v;
    }
  }

  const state = readStore();
  const now = new Date().toISOString();

  /* ==================== AUTH ==================== */
  if (method === 'GET' && path === '/auth/status') {
    return {
      ok: true,
      bootstrapRequired: false,
      envPasscodeActive: false,
      allowSelfRegistration: state.settings.allowSelfRegistration,
    };
  }

  if (method === 'GET' && path === '/auth/me') {
    const user = getCurrentUser(state);
    if (user && user.status === 'blocked') {
      writeSessionUserId(null);
      throw apiError(403, user.blockReason || 'Your account has been restricted by an administrator.', 'ACCOUNT_BLOCKED');
    }
    const notifs = user ? state.notifications.filter((n) => n.userId === user.id).slice(0, 20) : [];
    return {
      ok: true,
      authenticated: Boolean(user),
      user: sanitizeUser(user),
      bootstrapRequired: false,
      envPasscodeActive: false,
      settings: state.settings,
      notifications: notifs,
      unreadCount: notifs.filter((n) => !n.read).length,
    };
  }

  if (method === 'POST' && path === '/auth/demo-admin-session') {
    const admin =
      state.users.find((u) => u.role === 'superadmin') ||
      state.users.find((u) => u.role === 'admin');
    if (!admin) throw apiError(404, 'No administrator account configured.');
    admin.status = 'active';
    admin.lastLoginAt = now;
    saveStore(state);
    writeSessionUserId(admin.id);
    return { ok: true, token: `demo-token-${admin.id}`, user: sanitizeUser(admin) };
  }

  if (method === 'POST' && path === '/auth/login') {
    const identifier = cleanText(body?.identifier, 80).toLowerCase();
    const password = String(body?.password || '');
    if (!identifier || !password) {
      throw apiError(400, 'Please enter both username and password.');
    }

    const found = state.users.find(
      (u) => u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier
    );
    if (!found) {
      throw apiError(401, 'Invalid username or password.');
    }
    if (found.status === 'blocked') {
      throw apiError(403, found.blockReason || 'This account is currently blocked.', 'ACCOUNT_BLOCKED');
    }
    if (found.password !== password) {
      throw apiError(401, 'Invalid username or password.');
    }
    const expectedRole = cleanText(body?.expectedRole, 20).toLowerCase();
    if (expectedRole === 'superadmin' && found.role !== 'superadmin') {
      throw apiError(403, 'Access denied. Only Super Admin accounts can sign in here.');
    }
    if (expectedRole === 'admin' && found.role !== 'admin') {
      throw apiError(403, 'Access denied. Only Admin accounts can sign in here.');
    }
    if (expectedRole === 'user' && found.role !== 'user') {
      throw apiError(403, 'Please use the dedicated Admin or Super Admin login page.');
    }

    found.lastLoginAt = now;
    pushActivity(state, {
      actorId: found.id,
      actorUsername: found.username,
      actorRole: found.role,
      action: 'USER_LOGIN',
      targetType: 'session',
      targetId: found.id,
      targetLabel: found.username,
      details: `${found.username} (${found.role}) signed in.`,
    });
    saveStore(state);
    writeSessionUserId(found.id);
    return { ok: true, token: `demo-token-${found.id}`, user: sanitizeUser(found) };
  }

  if (method === 'POST' && (path === '/auth/register' || path === '/auth/bootstrap-admin')) {
    const username = cleanText(body?.username, 32).toLowerCase();
    const fullName = cleanText(body?.fullName || username, 80);
    const email = cleanText(body?.email || `${username}@sportzone.demo`, 100).toLowerCase();
    const mobile = cleanText(body?.mobile || '+91 90000 00000', 24);
    const password = String(body?.password || 'User@123');
    if (!username || username.length < 3) throw apiError(400, 'Username must be at least 3 characters.');
    if (state.users.some((u) => u.username.toLowerCase() === username)) {
      throw apiError(409, 'Username is already taken.');
    }
    const defaultAdmin = state.users.find((u) => u.role === 'admin');
    const newUser = {
      id: genId('USR'),
      username,
      fullName,
      email,
      mobile,
      role: 'user',
      status: 'active',
      blockReason: null,
      parentAdminId: defaultAdmin?.id || null,
      parentAdminUsername: defaultAdmin?.username || null,
      createdBy: defaultAdmin?.id || null,
      createdByUsername: defaultAdmin?.username || 'SYSTEM',
      virtualBalance: 0,
      fundTransferEnabled: true,
      withdrawalEnabled: true,
      password,
      transactionPassword: String(body?.transactionPassword || ''),
      createdAt: now,
      lastLoginAt: now,
    };
    state.users.unshift(newUser);
    saveStore(state);
    writeSessionUserId(newUser.id);
    return { ok: true, token: `demo-token-${newUser.id}`, user: sanitizeUser(newUser) };
  }

  if (method === 'POST' && path === '/auth/logout') {
    writeSessionUserId(null);
    return { ok: true };
  }

  if (method === 'POST' && path === '/auth/change-password') {
    const curr = getCurrentUser(state) || getAdminActor(state);
    const targetType = body?.mode === 'transaction' || body?.type === 'transaction' ? 'transaction' : 'login';
    const newPwd = String(body?.newPassword || '');
    if (newPwd.length < 4) throw apiError(400, 'New password must be at least 4 characters.');
    if (targetType === 'transaction') curr.transactionPassword = newPwd;
    else curr.password = newPwd;
    pushActivity(state, {
      actorId: curr.id,
      actorUsername: curr.username,
      actorRole: curr.role,
      action: targetType === 'transaction' ? 'TX_PASSWORD_UPDATED' : 'PASSWORD_CHANGED',
      targetType: 'security',
      targetId: curr.id,
      targetLabel: curr.username,
      details: `Updated ${targetType} password in demo account.`,
    });
    saveStore(state);
    return {
      ok: true,
      user: sanitizeUser(curr),
      message: `${targetType === 'transaction' ? 'Transaction' : 'Login'} password updated.`,
    };
  }

  /* ==================== PUBLIC SETTINGS & WALLET ==================== */
  if (method === 'GET' && path === '/settings/public') {
    return { ok: true, settings: state.settings };
  }

  if (method === 'GET' && path === '/wallet/summary') {
    const user = getCurrentUser(state) || state.users.find((u) => u.role === 'user') || state.users[0];
    const today = getTodayUtcDate();
    const dailyTransferred = state.transfers
      .filter((t) => t.senderId === user.id && t.status === 'completed' && t.createdAt.startsWith(today))
      .reduce((s, t) => s + t.amount, 0);
    const dailyWithdrawn = state.withdrawals
      .filter((w) => w.userId === user.id && ['pending', 'approved'].includes(w.status) && w.createdAt.startsWith(today))
      .reduce((s, w) => s + w.amount, 0);
    const notifs = state.notifications.filter((n) => n.userId === user.id).slice(0, 30);
    return {
      ok: true,
      user: sanitizeUser(user),
      dailyTransferred: roundMoney(dailyTransferred),
      dailyWithdrawn: roundMoney(dailyWithdrawn),
      limits: state.settings,
      notifications: notifs,
      unreadCount: notifs.filter((n) => !n.read).length,
    };
  }

  if (method === 'POST' && path === '/wallet/verify-receiver') {
    const q = cleanText(body?.receiver, 80).toLowerCase();
    const curr = getCurrentUser(state);
    if (!q) throw apiError(400, 'Enter a receiver username or User ID.');
    const target = state.users.find((u) => u.username.toLowerCase() === q || u.id.toLowerCase() === q);
    if (!target) throw apiError(404, 'No user found with that Username or User ID.');
    if (curr && target.id === curr.id) throw apiError(400, 'Self-transfers are not allowed.');
    if (target.status === 'blocked') throw apiError(400, 'Receiver account is blocked.');
    return {
      ok: true,
      receiver: { id: target.id, username: target.username, fullName: target.fullName, status: target.status },
    };
  }

  if (method === 'POST' && path === '/wallet/transfer') {
    const sender = getCurrentUser(state) || getAdminActor(state);
    const q = cleanText(body?.receiver, 80).toLowerCase();
    const amount = parsePositiveAmount(body?.amount);
    const remarks = cleanText(body?.remarks || 'Virtual credit transfer', 180);
    if (!amount) throw apiError(400, 'Enter a valid positive amount.');
    const receiver = state.users.find((u) => u.username.toLowerCase() === q || u.id.toLowerCase() === q);
    if (!receiver) throw apiError(404, 'Receiver account not found.');
    if (receiver.id === sender.id) throw apiError(400, 'Cannot transfer to your own account.');
    if (receiver.status === 'blocked') throw apiError(400, 'Receiver account is blocked.');
    if (sender.virtualBalance < amount) throw apiError(400, 'Insufficient virtual balance.');

    const sOpen = sender.virtualBalance;
    const sClose = roundMoney(sOpen - amount);
    const rOpen = receiver.virtualBalance;
    const rClose = roundMoney(rOpen + amount);
    sender.virtualBalance = sClose;
    receiver.virtualBalance = rClose;

    const transfer = {
      id: genId('TRF'),
      senderId: sender.id,
      senderUsername: sender.username,
      senderFullName: sender.fullName,
      receiverId: receiver.id,
      receiverUsername: receiver.username,
      receiverFullName: receiver.fullName,
      initiatedBy: sender.role === 'user' ? 'user' : sender.role,
      initiatedByUsername: sender.username,
      amount,
      senderOpeningBalance: sOpen,
      senderClosingBalance: sClose,
      receiverOpeningBalance: rOpen,
      receiverClosingBalance: rClose,
      status: 'completed',
      remarks,
      createdAt: now,
    };
    state.transfers.unshift(transfer);
    state.transactions.unshift(
      {
        id: genId('TXN'),
        userId: receiver.id,
        username: receiver.username,
        userRole: receiver.role,
        parentAdminId: receiver.parentAdminId || null,
        senderId: sender.id,
        senderUsername: sender.username,
        receiverId: receiver.id,
        receiverUsername: receiver.username,
        type: 'transfer_in',
        amount,
        credit: amount,
        debit: 0,
        openingBalance: rOpen,
        closingBalance: rClose,
        status: 'completed',
        remarks: `Received from ${sender.username}: ${remarks}`,
        actorId: sender.id,
        actorUsername: sender.username,
        createdAt: now,
      },
      {
        id: genId('TXN'),
        userId: sender.id,
        username: sender.username,
        userRole: sender.role,
        parentAdminId: sender.parentAdminId || null,
        senderId: sender.id,
        senderUsername: sender.username,
        receiverId: receiver.id,
        receiverUsername: receiver.username,
        type: 'transfer_out',
        amount,
        credit: 0,
        debit: amount,
        openingBalance: sOpen,
        closingBalance: sClose,
        status: 'completed',
        remarks: `Sent to ${receiver.username}: ${remarks}`,
        actorId: sender.id,
        actorUsername: sender.username,
        createdAt: now,
      }
    );
    saveStore(state);
    return { ok: true, transfer, user: sanitizeUser(sender) };
  }

  if (method === 'GET' && path === '/wallet/transfers') {
    const user = getCurrentUser(state);
    let list = user
      ? state.transfers.filter((t) => t.senderId === user.id || t.receiverId === user.id)
      : state.transfers;
    if (mergedParams.direction === 'sent' && user) list = list.filter((t) => t.senderId === user.id);
    if (mergedParams.direction === 'received' && user) list = list.filter((t) => t.receiverId === user.id);
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.senderUsername.toLowerCase().includes(q) ||
          t.receiverUsername.toLowerCase().includes(q) ||
          String(t.remarks || '').toLowerCase().includes(q)
      );
    }
    list = filterByDateRange(list, mergedParams.dateFrom || mergedParams.from, mergedParams.dateTo || mergedParams.to);
    return { ok: true, ...paginate(list, mergedParams, 20) };
  }

  if (method === 'GET' && path === '/wallet/statement') {
    const user = getCurrentUser(state);
    let list = user ? state.transactions.filter((t) => t.userId === user.id) : state.transactions;
    if (mergedParams.type === 'credit') {
      list = list.filter((t) => Number(t.credit || 0) > 0);
    } else if (mergedParams.type === 'debit') {
      list = list.filter((t) => Number(t.debit || 0) > 0);
    } else if (mergedParams.type && mergedParams.type !== 'all') {
      list = list.filter((t) => t.type === mergedParams.type);
    }
    list = filterByDateRange(list, mergedParams.dateFrom || mergedParams.from, mergedParams.dateTo || mergedParams.to);
    return { ok: true, ...paginate(list, mergedParams, 25) };
  }

  if (method === 'POST' && path === '/wallet/notifications/read') {
    const user = getCurrentUser(state);
    state.notifications.forEach((n) => {
      if ((!user || n.userId === user.id) && (!body?.id || n.id === body.id)) {
        n.read = true;
      }
    });
    saveStore(state);
    return { ok: true };
  }

  if (method === 'POST' && path === '/wallet/sync-bet') {
    const user = getCurrentUser(state);
    if (!user) return { ok: true };
    const stake = Number(body?.stake || 0);
    const liability = Number(body?.liability || stake);
    const balanceDelta =
      body?.balanceDelta !== undefined && Number.isFinite(Number(body.balanceDelta))
        ? Number(body.balanceDelta)
        : -liability;
    const open = roundMoney(user.virtualBalance);
    const close = Math.max(0, roundMoney(open + balanceDelta));
    user.virtualBalance = close;

    const betId = body?.betId || genId('BET');
    state.bets.unshift({
      id: betId,
      userId: user.id,
      username: user.username,
      parentAdminId: user.parentAdminId || null,
      fixtureId: String(body?.fixtureId || ''),
      eventName: cleanText(body?.eventName || 'Match', 120),
      marketName: cleanText(body?.marketName || 'MATCH_ODDS', 60),
      selection: cleanText(body?.selection || 'Selection', 80),
      side: body?.side || 'back',
      stake,
      liability,
      odds: Number(body?.odds || 1),
      potentialProfit: Number(body?.potentialProfit || 0),
      status: 'matched',
      settledPayout: 0,
      placedAt: now,
      settledAt: null,
    });
    state.transactions.unshift({
      id: genId('TXN'),
      userId: user.id,
      username: user.username,
      userRole: user.role,
      parentAdminId: user.parentAdminId || null,
      senderId: balanceDelta < 0 ? user.id : 'EXCHANGE',
      senderUsername: balanceDelta < 0 ? user.username : 'EXCHANGE',
      receiverId: balanceDelta < 0 ? 'EXCHANGE' : user.id,
      receiverUsername: balanceDelta < 0 ? 'EXCHANGE' : user.username,
      type: balanceDelta >= 0 ? 'cashout_release' : 'bet_stake',
      amount: Math.abs(roundMoney(balanceDelta)),
      credit: balanceDelta > 0 ? roundMoney(balanceDelta) : 0,
      debit: balanceDelta < 0 ? Math.abs(roundMoney(balanceDelta)) : 0,
      openingBalance: open,
      closingBalance: close,
      status: 'completed',
      remarks: `${body?.marketName || 'MATCH_ODDS'}: ${body?.selection || ''}`,
      actorId: user.id,
      actorUsername: user.username,
      createdAt: now,
    });
    saveStore(state);
    return { ok: true, user: sanitizeUser(user) };
  }

  /**
   * Persist Match Settlement (Winning, Losing, and Cancelled/Void Demo Bets)
   * Updates user virtualBalance atomically, marks bet statuses, writes ledger entries & settlement records.
   */
  if (method === 'POST' && path === '/wallet/sync-settlement') {
    const user = getCurrentUser(state);
    if (!user) return { ok: true };

    const fixtureId = String(body?.fixtureId || '');
    const eventName = cleanText(body?.eventName || 'Match Settlement', 140);
    const items = Array.isArray(body?.items) ? body.items : [];
    const totalCredit = Math.max(0, roundMoney(body?.totalCredit || 0));

    const open = roundMoney(user.virtualBalance);
    const close = roundMoney(open + totalCredit);
    user.virtualBalance = close;

    let runningOpen = open;
    items.forEach((item) => {
      const outcome = String(item.outcome || 'lost').toLowerCase(); // 'won' | 'lost' | 'void'
      const returnAmt = Math.max(0, roundMoney(item.returnAmount || 0));
      const stakeAmt = roundMoney(item.stake || 0);
      const liabilityAmt = roundMoney(item.liability || stakeAmt);
      const itemClose = roundMoney(runningOpen + returnAmt);

      // Update existing bet record if present, or store it so Admin reports stay complete
      const existingBet = state.bets.find(
        (b) =>
          (item.betId && b.id === item.betId) ||
          (b.userId === user.id &&
            b.fixtureId === fixtureId &&
            b.marketName === item.marketName &&
            b.selection === item.selection &&
            ['matched', 'pending', 'unmatched'].includes(b.status))
      );
      if (existingBet) {
        existingBet.status = outcome;
        existingBet.settledPayout = returnAmt;
        existingBet.settledReason = cleanText(item.reason || '', 160);
        existingBet.settledAt = now;
      } else {
        state.bets.unshift({
          id: item.betId || genId('BET'),
          userId: user.id,
          username: user.username,
          parentAdminId: user.parentAdminId || null,
          fixtureId,
          eventName,
          marketName: cleanText(item.marketName || 'MATCH_ODDS', 60),
          selection: cleanText(item.selection || 'Selection', 80),
          side: item.side || 'back',
          stake: stakeAmt,
          liability: liabilityAmt,
          odds: Number(item.odds || 1),
          potentialProfit: roundMoney(item.potentialProfit || 0),
          status: outcome,
          settledPayout: returnAmt,
          settledReason: cleanText(item.reason || '', 160),
          placedAt: item.placedAt || now,
          settledAt: now,
        });
      }

      // Persist match settlement record
      state.settlements.unshift({
        id: genId('STL'),
        userId: user.id,
        username: user.username,
        parentAdminId: user.parentAdminId || null,
        fixtureId,
        eventName,
        marketName: cleanText(item.marketName || 'MATCH_ODDS', 60),
        selection: cleanText(item.selection || 'Selection', 80),
        outcome,
        stake: stakeAmt,
        liability: liabilityAmt,
        walletCredit: returnAmt,
        netPL: outcome === 'void' ? 0 : roundMoney(returnAmt - liabilityAmt),
        openingBalance: runningOpen,
        closingBalance: itemClose,
        reason: cleanText(item.reason || `Settled ${outcome.toUpperCase()}`, 160),
        settledAt: now,
      });

      const txType =
        outcome === 'void'
          ? 'bet_void_refund'
          : outcome === 'won'
          ? 'bet_win'
          : returnAmt > 0
          ? 'bet_settlement_return'
          : 'bet_loss';

      state.transactions.unshift({
        id: genId('TXN'),
        userId: user.id,
        username: user.username,
        userRole: user.role,
        parentAdminId: user.parentAdminId || null,
        senderId: 'EXCHANGE',
        senderUsername: 'EXCHANGE',
        receiverId: user.id,
        receiverUsername: user.username,
        type: txType,
        amount: returnAmt > 0 ? returnAmt : liabilityAmt,
        credit: returnAmt,
        debit: 0,
        openingBalance: runningOpen,
        closingBalance: itemClose,
        status: 'completed',
        remarks:
          cleanText(item.label, 180) ||
          `Settled ${outcome.toUpperCase()} (${item.marketName || 'MATCH_ODDS'}): ${item.selection || ''}`,
        actorId: 'SYSTEM',
        actorUsername: 'settlement',
        createdAt: now,
      });

      runningOpen = itemClose;
    });

    // Ensure closing balance reflects exact totalCredit even if items were empty
    user.virtualBalance = close;
    state.settlements = state.settlements.slice(0, 500);
    saveStore(state);
    return { ok: true, user: sanitizeUser(user) };
  }

  if (method === 'POST' && path === '/wallet/sync-casino') {
    const user = getCurrentUser(state);
    if (!user) return { ok: true };
    const stake = Number(body?.stake || 0);
    const payout = Number(body?.payout || 0);
    const net = roundMoney(payout - stake);
    const open = roundMoney(user.virtualBalance);
    const close = Math.max(0, roundMoney(open + net));
    user.virtualBalance = close;
    state.casinoResults.unshift({
      id: genId('CAS'),
      userId: user.id,
      username: user.username,
      parentAdminId: user.parentAdminId || null,
      gameName: cleanText(body?.gameName || 'Casino', 60),
      roundId: genId('RND'),
      recordedResult: cleanText(body?.summary || '', 180),
      stake,
      netCoins: net,
      status: body?.won ? 'win' : net === 0 ? 'push' : 'loss',
      playedAt: now,
    });
    state.transactions.unshift({
      id: genId('TXN'),
      userId: user.id,
      username: user.username,
      userRole: user.role,
      parentAdminId: user.parentAdminId || null,
      senderId: net >= 0 ? 'CASINO' : user.id,
      senderUsername: net >= 0 ? 'CASINO' : user.username,
      receiverId: net >= 0 ? user.id : 'CASINO',
      receiverUsername: net >= 0 ? user.username : 'CASINO',
      type: net >= 0 ? 'casino_win' : 'casino_wager',
      amount: Math.abs(net),
      credit: net > 0 ? net : 0,
      debit: net < 0 ? Math.abs(net) : 0,
      openingBalance: open,
      closingBalance: close,
      status: 'completed',
      remarks: `${cleanText(body?.gameName || 'Casino', 60)}: ${cleanText(body?.summary || '', 120)}`,
      actorId: user.id,
      actorUsername: user.username,
      createdAt: now,
    });
    saveStore(state);
    return { ok: true, user: sanitizeUser(user) };
  }

  if (method === 'POST' && path === '/wallet/demo-topup') {
    const user = getCurrentUser(state);
    if (!user) return { ok: true };
    const amt = Math.floor(Number(body?.amount || 0));
    if (!Number.isFinite(amt) || amt <= 0 || amt > 10000000) {
      throw apiError(400, 'Enter a valid amount between 1 and 10,000,000.');
    }
    const open = roundMoney(user.virtualBalance);
    const close = roundMoney(open + amt);
    user.virtualBalance = close;
    state.transactions.unshift({
      id: genId('TXN'),
      userId: user.id,
      username: user.username,
      userRole: user.role,
      parentAdminId: user.parentAdminId || null,
      senderId: 'DEMO_FAUCET',
      senderUsername: 'DEMO_TOPUP',
      receiverId: user.id,
      receiverUsername: user.username,
      type: 'demo_topup',
      amount: amt,
      credit: amt,
      debit: 0,
      openingBalance: open,
      closingBalance: close,
      status: 'completed',
      remarks: cleanText(body?.remarks || 'Demo Balance Top-Up', 120),
      actorId: user.id,
      actorUsername: user.username,
      createdAt: now,
    });
    saveStore(state);
    return { ok: true, user: sanitizeUser(user) };
  }

  /* ==================== ADMIN & SUPER ADMIN ROUTES ==================== */
  if (method === 'GET' && path === '/admin/dashboard') {
    const actor = getAdminActor(state);
    const superMode = isSuperAdminRole(actor);
    const today = getTodayUtcDate();

    const superAdmins = state.users.filter((u) => u.role === 'superadmin');
    const admins = state.users.filter((u) => u.role === 'admin').sort((a, b) => a.username.localeCompare(b.username));
    const allNormalUsers = state.users.filter((u) => u.role === 'user');

    if (superMode) {
      const adminHierarchy = buildAdminHierarchy(state, admins);

      // All global dashboard stats calculated dynamically from stored accounts & transactions
      const totalSuperAdmins = superAdmins.length;
      const totalAdmins = admins.length;
      const totalUsers = allNormalUsers.length;
      const totalRegisteredAccounts = state.users.length;

      const totalVirtualCreditsAllocated = roundMoney(
        adminHierarchy.reduce((sum, item) => sum + item.receivedCredits, 0)
      );
      const totalDistributedCredits = roundMoney(
        adminHierarchy.reduce((sum, item) => sum + item.distributedCredits, 0)
      );
      const totalRemainingAdminCredits = roundMoney(
        admins.reduce((sum, a) => sum + Number(a.virtualBalance || 0), 0)
      );
      const totalUserWalletBalance = roundMoney(
        allNormalUsers.reduce((sum, u) => sum + Number(u.virtualBalance || 0), 0)
      );

      const activeUsers = state.users.filter((u) => u.status === 'active').length;
      const blockedUsers = state.users.filter((u) => u.status === 'blocked').length;
      const todaysRegistrations = state.users.filter((u) => u.createdAt.startsWith(today)).length;
      const totalVirtualTransfers = state.transfers.length;
      const settledBetsCount = state.bets.filter((b) => ['won', 'lost', 'void'].includes(b.status)).length;

      const chartDays = Math.min(30, Math.max(7, Number(params?.days) || 7));
      const chartSeries = [];
      for (let i = chartDays - 1; i >= 0; i -= 1) {
        const d = new Date(Date.now() - i * 86_400_000);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const registrations = state.users.filter((u) => u.createdAt.startsWith(key)).length;
        const creditsIssued = state.transactions
          .filter((tx) => (tx.type === 'superadmin_allocation' || tx.type === 'admin_credit') && tx.createdAt.startsWith(key))
          .reduce((s, tx) => s + Number(tx.credit || 0), 0);
        const transfersVolume = state.transfers
          .filter((t) => t.createdAt.startsWith(key))
          .reduce((s, t) => s + Number(t.amount || 0), 0);
        chartSeries.push({
          date: key,
          label,
          registrations,
          creditsIssued: roundMoney(creditsIssued),
          transfersVolume: roundMoney(transfersVolume),
        });
      }

      return {
        ok: true,
        viewerRole: 'superadmin',
        metrics: {
          totalSuperAdmins,
          totalAdmins,
          totalUsers,
          totalRegisteredAccounts,
          totalVirtualCreditsAllocated,
          totalDistributedCredits,
          totalRemainingAdminCredits,
          totalUserWalletBalance,
          activeUsers,
          blockedUsers,
          todaysRegistrations,
          totalVirtualTransfers,
          settledBetsCount,
          pendingSimulatedWithdrawals: state.withdrawals.filter((w) => w.status === 'pending').length,
          completedSimulatedWithdrawals: state.withdrawals.filter((w) => w.status === 'approved').length,
        },
        adminHierarchy,
        chartSeries,
        recentUsers: [...state.users]
          .filter((u) => u.role !== 'superadmin')
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 8)
          .map(sanitizeUser),
        reports: {
          superAdminToAdmin: state.transactions
            .filter((t) => classifyReportCategory(t) === 'superadmin_to_admin')
            .slice(0, 15),
          adminToUser: state.transactions
            .filter((t) => classifyReportCategory(t) === 'admin_to_user')
            .slice(0, 15),
          userActivity: state.transactions
            .filter((t) => classifyReportCategory(t) === 'user_activity')
            .slice(0, 15),
        },
      };
    }

    // Scoped Dashboard for individual Admin (sees ONLY their own balance & their assigned Users)
    const [myHierarchy] = buildAdminHierarchy(state, [actor]);
    const myUsers = state.users.filter((u) => u.role === 'user' && u.parentAdminId === actor.id);
    const myScopeIds = getScopedUserIdsForAdmin(state, actor);
    const scopedTx = state.transactions.filter((t) => myScopeIds.has(t.userId));
    const scopedTransfers = state.transfers.filter(
      (t) => myScopeIds.has(t.senderId) || myScopeIds.has(t.receiverId)
    );

    const chartDays = Math.min(30, Math.max(7, Number(params?.days) || 7));
    const chartSeries = [];
    for (let i = chartDays - 1; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const registrations = myUsers.filter((u) => u.createdAt.startsWith(key)).length;
      const creditsIssued = scopedTx
        .filter((tx) => tx.type === 'admin_credit' && tx.createdAt.startsWith(key))
        .reduce((s, tx) => s + Number(tx.credit || 0), 0);
      const transfersVolume = scopedTransfers
        .filter((t) => t.createdAt.startsWith(key))
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      chartSeries.push({
        date: key,
        label,
        registrations,
        creditsIssued: roundMoney(creditsIssued),
        transfersVolume: roundMoney(transfersVolume),
      });
    }

    return {
      ok: true,
      viewerRole: 'admin',
      metrics: {
        totalUsers: myUsers.length,
        activeUsers: myUsers.filter((u) => u.status === 'active').length,
        blockedUsers: myUsers.filter((u) => u.status === 'blocked').length,
        todaysRegistrations: myUsers.filter((u) => u.createdAt.startsWith(today)).length,
        adminReceivedCredits: myHierarchy?.receivedCredits || 0,
        adminDistributedCredits: myHierarchy?.distributedCredits || 0,
        adminRemainingCredits: roundMoney(actor.virtualBalance),
        totalUserWalletBalance: myHierarchy?.totalUserWallet || 0,
        totalVirtualTransfers: scopedTransfers.length,
        openBetsCount: myHierarchy?.report?.openBets || 0,
        settledBetsCount: myHierarchy?.report?.settledBets || 0,
      },
      adminHierarchy: myHierarchy ? [myHierarchy] : [],
      chartSeries,
      recentUsers: [...myUsers]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8)
        .map(sanitizeUser),
      reports: {
        superAdminToAdmin: scopedTx
          .filter((t) => t.userId === actor.id && classifyReportCategory(t) === 'superadmin_to_admin')
          .slice(0, 15),
        adminToUser: scopedTx
          .filter((t) => t.userId !== actor.id && classifyReportCategory(t) === 'admin_to_user')
          .slice(0, 15),
        userActivity: scopedTx
          .filter((t) => t.userId !== actor.id && classifyReportCategory(t) === 'user_activity')
          .slice(0, 15),
      },
    };
  }

  if (method === 'GET' && path === '/admin/users') {
    const actor = getAdminActor(state);
    const superMode = isSuperAdminRole(actor);
    const search = cleanText(mergedParams.search, 80).toLowerCase();
    const status = cleanText(mergedParams.status, 20).toLowerCase();
    const roleFilter = cleanText(mergedParams.role, 20).toLowerCase();
    const parentAdminId = cleanText(mergedParams.parentAdminId, 40);
    const transferFilter = cleanText(mergedParams.transfer, 20).toLowerCase();
    const withdrawalFilter = cleanText(mergedParams.withdrawal, 20).toLowerCase();
    const sortBy = cleanText(mergedParams.sortBy, 32) || 'createdAt';
    const sortDir = mergedParams.sortDir === 'asc' ? 1 : -1;

    // Enforce strict Admin scoping: Admin sees ONLY their own assigned Users
    let rows = superMode
      ? state.users.filter((u) => u.role !== 'superadmin').map(sanitizeUser)
      : state.users.filter((u) => u.role === 'user' && u.parentAdminId === actor.id).map(sanitizeUser);

    if (superMode && (roleFilter === 'admin' || roleFilter === 'user')) {
      rows = rows.filter((u) => u.role === roleFilter);
    }
    if (superMode && parentAdminId) {
      rows = rows.filter((u) => u.parentAdminId === parentAdminId);
    }
    if (status === 'active' || status === 'blocked') rows = rows.filter((u) => u.status === status);
    if (transferFilter === 'enabled') rows = rows.filter((u) => u.fundTransferEnabled);
    else if (transferFilter === 'disabled') rows = rows.filter((u) => !u.fundTransferEnabled);
    if (withdrawalFilter === 'enabled') rows = rows.filter((u) => u.withdrawalEnabled);
    else if (withdrawalFilter === 'disabled') rows = rows.filter((u) => !u.withdrawalEnabled);
    if (search) {
      rows = rows.filter(
        (u) =>
          u.id.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          u.fullName.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          u.mobile.toLowerCase().includes(search) ||
          String(u.parentAdminUsername || '').toLowerCase().includes(search)
      );
    }
    rows.sort((a, b) => {
      if (sortBy === 'virtualBalance') return (a.virtualBalance - b.virtualBalance) * sortDir;
      if (sortBy === 'username') return a.username.localeCompare(b.username) * sortDir;
      if (sortBy === 'fullName') return a.fullName.localeCompare(b.fullName) * sortDir;
      return a.createdAt.localeCompare(b.createdAt) * sortDir;
    });
    return { ok: true, ...paginate(rows, mergedParams, 20) };
  }

  if (method === 'POST' && path === '/admin/users') {
    const actor = getAdminActor(state);
    const superMode = isSuperAdminRole(actor);
    const requestedRole = body?.role === 'admin' ? 'admin' : 'user';

    if (requestedRole === 'admin' && !superMode) {
      throw apiError(403, 'Only Super Admin can create Admin accounts.');
    }

    const fullName = cleanText(body?.fullName, 80);
    const username = cleanText(body?.username, 32).toLowerCase();
    const email = cleanText(body?.email, 100).toLowerCase();
    const mobile = cleanText(body?.mobile, 24);
    const password = String(body?.password || '');
    const initialBalance = Math.max(0, roundMoney(body?.initialBalance || 0));

    if (!fullName || fullName.length < 2) throw apiError(400, 'Full name is required.');
    if (!username || username.length < 3) throw apiError(400, 'Username must be at least 3 characters.');
    if (!password || password.length < 6) throw apiError(400, 'Password must be at least 6 characters.');
    if (state.users.some((u) => u.username.toLowerCase() === username)) {
      throw apiError(409, 'Username already exists.');
    }

    if (requestedRole === 'admin') {
      const newAdmin = {
        id: genId('ADM'),
        username,
        fullName,
        email: email || `${username}@sportzone.demo`,
        mobile: mobile || '+91 90000 00000',
        role: 'admin',
        status: body?.status === 'blocked' ? 'blocked' : 'active',
        blockReason: body?.status === 'blocked' ? 'Created in blocked state by Super Admin' : null,
        parentAdminId: null,
        parentAdminUsername: null,
        createdBy: actor.id,
        createdByUsername: actor.username,
        virtualBalance: initialBalance,
        fundTransferEnabled: body?.fundTransferEnabled !== false,
        withdrawalEnabled: body?.withdrawalEnabled !== false,
        password,
        transactionPassword: String(body?.transactionPassword || ''),
        createdAt: now,
        lastLoginAt: null,
      };
      state.users.push(newAdmin);

      if (initialBalance > 0) {
        state.transactions.unshift({
          id: genId('TXN'),
          userId: newAdmin.id,
          username: newAdmin.username,
          userRole: 'admin',
          parentAdminId: null,
          senderId: actor.id,
          senderUsername: actor.username,
          receiverId: newAdmin.id,
          receiverUsername: newAdmin.username,
          type: 'superadmin_allocation',
          amount: initialBalance,
          credit: initialBalance,
          debit: 0,
          openingBalance: 0,
          closingBalance: initialBalance,
          status: 'completed',
          remarks: `Initial virtual demo credit allocation from ${actor.username}`,
          actorId: actor.id,
          actorUsername: actor.username,
          createdAt: now,
        });
      }

      pushActivity(state, {
        actorId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'ADMIN_CREATED',
        targetType: 'admin',
        targetId: newAdmin.id,
        targetLabel: newAdmin.username,
        details: `Created Admin ${newAdmin.username} with ${initialBalance.toLocaleString()} allocated virtual credits.`,
      });
      saveStore(state);
      return { ok: true, user: sanitizeUser(newAdmin) };
    }

    // Creating a User account (by Super Admin under a chosen Admin, or by Admin under themselves)
    let parentAdmin = null;
    if (superMode) {
      const targetParentId = cleanText(body?.parentAdminId, 40);
      parentAdmin = targetParentId
        ? state.users.find((u) => u.id === targetParentId && u.role === 'admin')
        : state.users.find((u) => u.role === 'admin');
      if (!parentAdmin) {
        throw apiError(400, 'Please select an Admin to assign this User account to.');
      }
    } else {
      parentAdmin = actor;
    }

    if (initialBalance > 0 && parentAdmin.virtualBalance < initialBalance) {
      throw apiError(
        400,
        `${parentAdmin.username} only has ${roundMoney(parentAdmin.virtualBalance).toLocaleString()} remaining virtual credits available.`
      );
    }

    const newUser = {
      id: genId('USR'),
      username,
      fullName,
      email: email || `${username}@sportzone.demo`,
      mobile: mobile || '+91 90000 00000',
      role: 'user',
      status: body?.status === 'blocked' ? 'blocked' : 'active',
      blockReason: body?.status === 'blocked' ? 'Created in blocked state by admin' : null,
      parentAdminId: parentAdmin.id,
      parentAdminUsername: parentAdmin.username,
      createdBy: actor.id,
      createdByUsername: actor.username,
      virtualBalance: initialBalance,
      fundTransferEnabled: body?.fundTransferEnabled !== false,
      withdrawalEnabled: body?.withdrawalEnabled !== false,
      password,
      transactionPassword: String(body?.transactionPassword || ''),
      createdAt: now,
      lastLoginAt: null,
    };
    state.users.push(newUser);

    if (initialBalance > 0) {
      const adminOpen = roundMoney(parentAdmin.virtualBalance);
      const adminClose = roundMoney(adminOpen - initialBalance);
      parentAdmin.virtualBalance = adminClose;

      state.transactions.unshift(
        {
          id: genId('TXN'),
          userId: newUser.id,
          username: newUser.username,
          userRole: 'user',
          parentAdminId: parentAdmin.id,
          senderId: parentAdmin.id,
          senderUsername: parentAdmin.username,
          receiverId: newUser.id,
          receiverUsername: newUser.username,
          type: 'admin_credit',
          amount: initialBalance,
          credit: initialBalance,
          debit: 0,
          openingBalance: 0,
          closingBalance: initialBalance,
          status: 'completed',
          remarks: `Initial virtual demo credits assigned from ${parentAdmin.username}`,
          actorId: actor.id,
          actorUsername: actor.username,
          createdAt: now,
        },
        {
          id: genId('TXN'),
          userId: parentAdmin.id,
          username: parentAdmin.username,
          userRole: 'admin',
          parentAdminId: null,
          senderId: parentAdmin.id,
          senderUsername: parentAdmin.username,
          receiverId: newUser.id,
          receiverUsername: newUser.username,
          type: 'admin_distribution',
          amount: initialBalance,
          credit: 0,
          debit: initialBalance,
          openingBalance: adminOpen,
          closingBalance: adminClose,
          status: 'completed',
          remarks: `Distributed initial virtual demo credits to ${newUser.username}`,
          actorId: actor.id,
          actorUsername: actor.username,
          createdAt: now,
        }
      );
    }

    pushActivity(state, {
      actorId: actor.id,
      actorUsername: actor.username,
      actorRole: actor.role,
      action: 'USER_CREATED',
      targetType: 'user',
      targetId: newUser.id,
      targetLabel: newUser.username,
      details: `Created user ${newUser.username} under ${parentAdmin.username} with initial balance ${initialBalance.toLocaleString()}.`,
    });
    saveStore(state);
    return {
      ok: true,
      user: sanitizeUser(newUser),
      actor: sanitizeUser(actor),
    };
  }

  // Dynamic /admin/users/:id/* routes
  const userMatch = path.match(/^\/admin\/users\/([^/]+)(?:\/([^/]+))?$/);
  if (userMatch) {
    const [, userId, subAction] = userMatch;
    const actor = getAdminActor(state);
    const target = state.users.find((u) => u.id === userId);
    if (!target) throw apiError(404, 'Account not found.');
    if (!canActorManageTarget(actor, target)) {
      throw apiError(403, 'You can only manage Users assigned to your Admin account.');
    }

    if (method === 'GET' && !subAction) {
      const userTx = state.transactions.filter((t) => t.userId === target.id);
      const userTransfers = state.transfers.filter((t) => t.senderId === target.id || t.receiverId === target.id);
      const userBets = state.bets.filter((b) => b.userId === target.id);
      return {
        ok: true,
        user: sanitizeUser(target),
        stats: {
          totalCredits: roundMoney(userTx.reduce((s, t) => s + Number(t.credit || 0), 0)),
          totalDebits: roundMoney(userTx.reduce((s, t) => s + Number(t.debit || 0), 0)),
          transferCount: userTransfers.length,
          betCount: userBets.length,
        },
        recentTransactions: userTx.slice(0, 15),
      };
    }

    if (method === 'PATCH' && !subAction) {
      if (body?.fullName) target.fullName = cleanText(body.fullName, 80);
      if (body?.email) target.email = cleanText(body.email, 100);
      if (body?.mobile) target.mobile = cleanText(body.mobile, 24);
      if (body?.status === 'active' || body?.status === 'blocked') target.status = body.status;
      if (typeof body?.fundTransferEnabled === 'boolean') target.fundTransferEnabled = body.fundTransferEnabled;
      if (typeof body?.withdrawalEnabled === 'boolean') target.withdrawalEnabled = body.withdrawalEnabled;
      pushActivity(state, {
        actorId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'USER_UPDATED',
        targetType: target.role,
        targetId: target.id,
        targetLabel: target.username,
        details: `Updated profile details for ${target.username}.`,
      });
      saveStore(state);
      return { ok: true, user: sanitizeUser(target) };
    }

    if (method === 'POST' && subAction === 'block') {
      if (target.role === 'superadmin') throw apiError(400, 'Super Admin account cannot be blocked.');
      target.status = 'blocked';
      target.blockReason = cleanText(body?.reason || 'Blocked by administrator', 180);
      pushActivity(state, {
        actorId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'USER_BLOCKED',
        targetType: target.role,
        targetId: target.id,
        targetLabel: target.username,
        details: target.blockReason,
      });
      saveStore(state);
      return { ok: true, user: sanitizeUser(target) };
    }

    if (method === 'POST' && subAction === 'unblock') {
      target.status = 'active';
      target.blockReason = null;
      pushActivity(state, {
        actorId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'USER_UNBLOCKED',
        targetType: target.role,
        targetId: target.id,
        targetLabel: target.username,
        details: `Unblocked account ${target.username}.`,
      });
      saveStore(state);
      return { ok: true, user: sanitizeUser(target) };
    }

    if (method === 'POST' && subAction === 'permissions') {
      if (typeof body?.fundTransferEnabled === 'boolean') target.fundTransferEnabled = body.fundTransferEnabled;
      if (typeof body?.withdrawalEnabled === 'boolean') target.withdrawalEnabled = body.withdrawalEnabled;
      pushActivity(state, {
        actorId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'PERMISSIONS_UPDATED',
        targetType: target.role,
        targetId: target.id,
        targetLabel: target.username,
        details: `Updated transfer/withdrawal permissions for ${target.username}.`,
      });
      saveStore(state);
      return { ok: true, user: sanitizeUser(target) };
    }

    if (method === 'POST' && subAction === 'reset-password') {
      const newPwd = String(body?.newPassword || '');
      const newTxPwd = String(body?.newTransactionPassword || '');
      if (!newPwd && !newTxPwd) throw apiError(400, 'Enter a new login or transaction password.');
      if (newPwd && newPwd.length < 4) throw apiError(400, 'Login password must be at least 4 characters.');
      if (newTxPwd && newTxPwd.length < 4) throw apiError(400, 'Transaction password must be at least 4 characters.');
      if (newPwd) target.password = newPwd;
      if (newTxPwd) target.transactionPassword = newTxPwd;
      pushActivity(state, {
        actorId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'PASSWORD_RESET',
        targetType: 'security',
        targetId: target.id,
        targetLabel: target.username,
        details: `Password reset for ${target.username}.`,
      });
      saveStore(state);
      return { ok: true, message: `Password reset for ${target.username}.` };
    }
  }

  if (method === 'POST' && path === '/admin/funds/adjust') {
    const actor = getAdminActor(state);
    const superMode = isSuperAdminRole(actor);
    const target = state.users.find((u) => u.id === body?.userId);
    const op = (body?.operation || body?.action) === 'debit' ? 'debit' : 'credit';
    const amount = parsePositiveAmount(body?.amount);
    const remarks = cleanText(body?.remarks || `${op === 'credit' ? 'Credit' : 'Debit'} virtual demo credits`, 180);

    if (!target) throw apiError(404, 'Account not found.');
    if (!canActorManageTarget(actor, target)) {
      throw apiError(403, 'You can only adjust virtual credits for your assigned Users.');
    }
    if (!amount) throw apiError(400, 'Please enter a valid positive amount.');
    if (op === 'debit' && target.virtualBalance < amount) {
      throw apiError(400, 'Insufficient balance to deduct that amount.');
    }

    // Case 1: Super Admin allocating/deducting virtual credits for an Admin
    if (target.role === 'admin') {
      if (!superMode) throw apiError(403, 'Only Super Admin can allocate credits to Admins.');
      const open = roundMoney(target.virtualBalance);
      const close = op === 'credit' ? roundMoney(open + amount) : roundMoney(open - amount);
      target.virtualBalance = close;

      const tx = {
        id: genId('TXN'),
        userId: target.id,
        username: target.username,
        userRole: 'admin',
        parentAdminId: null,
        senderId: op === 'credit' ? actor.id : target.id,
        senderUsername: op === 'credit' ? actor.username : target.username,
        receiverId: op === 'credit' ? target.id : actor.id,
        receiverUsername: op === 'credit' ? target.username : actor.username,
        type: op === 'credit' ? 'superadmin_allocation' : 'superadmin_deduction',
        amount,
        credit: op === 'credit' ? amount : 0,
        debit: op === 'debit' ? amount : 0,
        openingBalance: open,
        closingBalance: close,
        status: 'completed',
        remarks,
        actorId: actor.id,
        actorUsername: actor.username,
        createdAt: now,
      };
      state.transactions.unshift(tx);
      pushActivity(state, {
        actorId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: op === 'credit' ? 'ADMIN_ALLOCATED' : 'ADMIN_DEDUCTED',
        targetType: 'wallet',
        targetId: target.id,
        targetLabel: target.username,
        details: `${op === 'credit' ? 'Allocated' : 'Deducted'} ${amount.toLocaleString()} virtual credits for Admin ${target.username}.`,
      });
      saveStore(state);
      return { ok: true, user: sanitizeUser(target), transaction: tx };
    }

    // Case 2: Adjusting a User account (reconciles with their assigned parent Admin's remaining pool!)
    const parentAdmin = target.parentAdminId
      ? state.users.find((u) => u.id === target.parentAdminId && u.role === 'admin')
      : !superMode
      ? actor
      : null;

    if (parentAdmin && op === 'credit' && parentAdmin.virtualBalance < amount) {
      throw apiError(
        400,
        `${parentAdmin.username} has only ${roundMoney(parentAdmin.virtualBalance).toLocaleString()} remaining credits. Allocate more to ${parentAdmin.username} first.`
      );
    }

    const uOpen = roundMoney(target.virtualBalance);
    const uClose = op === 'credit' ? roundMoney(uOpen + amount) : roundMoney(uOpen - amount);
    target.virtualBalance = uClose;

    const userTx = {
      id: genId('TXN'),
      userId: target.id,
      username: target.username,
      userRole: 'user',
      parentAdminId: parentAdmin?.id || target.parentAdminId || null,
      senderId: op === 'credit' ? (parentAdmin?.id || actor.id) : target.id,
      senderUsername: op === 'credit' ? (parentAdmin?.username || actor.username) : target.username,
      receiverId: op === 'credit' ? target.id : (parentAdmin?.id || actor.id),
      receiverUsername: op === 'credit' ? target.username : (parentAdmin?.username || actor.username),
      type: op === 'credit' ? 'admin_credit' : 'admin_debit',
      amount,
      credit: op === 'credit' ? amount : 0,
      debit: op === 'debit' ? amount : 0,
      openingBalance: uOpen,
      closingBalance: uClose,
      status: 'completed',
      remarks,
      actorId: actor.id,
      actorUsername: actor.username,
      createdAt: now,
    };
    state.transactions.unshift(userTx);

    if (parentAdmin) {
      const aOpen = roundMoney(parentAdmin.virtualBalance);
      const aClose = op === 'credit' ? roundMoney(aOpen - amount) : roundMoney(aOpen + amount);
      parentAdmin.virtualBalance = aClose;
      state.transactions.unshift({
        id: genId('TXN'),
        userId: parentAdmin.id,
        username: parentAdmin.username,
        userRole: 'admin',
        parentAdminId: null,
        senderId: op === 'credit' ? parentAdmin.id : target.id,
        senderUsername: op === 'credit' ? parentAdmin.username : target.username,
        receiverId: op === 'credit' ? target.id : parentAdmin.id,
        receiverUsername: op === 'credit' ? target.username : parentAdmin.username,
        type: op === 'credit' ? 'admin_distribution' : 'admin_reclaim',
        amount,
        credit: op === 'debit' ? amount : 0,
        debit: op === 'credit' ? amount : 0,
        openingBalance: aOpen,
        closingBalance: aClose,
        status: 'completed',
        remarks:
          op === 'credit'
            ? `Distributed to ${target.username}: ${remarks}`
            : `Reclaimed from ${target.username}: ${remarks}`,
        actorId: actor.id,
        actorUsername: actor.username,
        createdAt: now,
      });
    }

    pushActivity(state, {
      actorId: actor.id,
      actorUsername: actor.username,
      actorRole: actor.role,
      action: op === 'credit' ? 'CREDITS_ISSUED' : 'CREDITS_DEDUCTED',
      targetType: 'wallet',
      targetId: target.id,
      targetLabel: target.username,
      details: `${op === 'credit' ? 'Added' : 'Deducted'} ${amount.toLocaleString()} virtual credits for ${target.username} (${remarks}).`,
    });
    saveStore(state);
    return { ok: true, user: sanitizeUser(target), transaction: userTx };
  }

  if (method === 'POST' && path === '/admin/funds/transfer') {
    const actor = getAdminActor(state);
    const superMode = isSuperAdminRole(actor);
    const sender = state.users.find((u) => u.id === body?.senderId);
    const receiver = state.users.find((u) => u.id === body?.receiverId);
    const amount = parsePositiveAmount(body?.amount);
    const remarks = cleanText(body?.remarks || 'Admin-initiated virtual transfer', 180);

    if (!sender || !receiver) throw apiError(404, 'Sender or receiver not found.');
    if (!superMode) {
      const scopeIds = getScopedUserIdsForAdmin(state, actor);
      if (!scopeIds.has(sender.id) || !scopeIds.has(receiver.id)) {
        throw apiError(403, 'You can only transfer credits within your assigned Users.');
      }
    }
    if (sender.id === receiver.id) throw apiError(400, 'Sender and receiver must be different accounts.');
    if (!amount) throw apiError(400, 'Enter a valid positive amount.');
    if (sender.virtualBalance < amount) throw apiError(400, 'Sender has insufficient virtual balance.');

    const sOpen = roundMoney(sender.virtualBalance);
    const sClose = roundMoney(sOpen - amount);
    const rOpen = roundMoney(receiver.virtualBalance);
    const rClose = roundMoney(rOpen + amount);
    sender.virtualBalance = sClose;
    receiver.virtualBalance = rClose;

    const isAdminToOwnUser = sender.role === 'admin' && receiver.role === 'user' && receiver.parentAdminId === sender.id;
    const isOwnUserToAdmin = receiver.role === 'admin' && sender.role === 'user' && sender.parentAdminId === receiver.id;

    const transfer = {
      id: genId('TRF'),
      senderId: sender.id,
      senderUsername: sender.username,
      senderFullName: sender.fullName,
      receiverId: receiver.id,
      receiverUsername: receiver.username,
      receiverFullName: receiver.fullName,
      initiatedBy: actor.role,
      initiatedByUsername: actor.username,
      amount,
      senderOpeningBalance: sOpen,
      senderClosingBalance: sClose,
      receiverOpeningBalance: rOpen,
      receiverClosingBalance: rClose,
      status: 'completed',
      remarks,
      createdAt: now,
    };
    state.transfers.unshift(transfer);
    state.transactions.unshift(
      {
        id: genId('TXN'),
        userId: receiver.id,
        username: receiver.username,
        userRole: receiver.role,
        parentAdminId: receiver.parentAdminId || null,
        senderId: sender.id,
        senderUsername: sender.username,
        receiverId: receiver.id,
        receiverUsername: receiver.username,
        type: isAdminToOwnUser ? 'admin_credit' : isOwnUserToAdmin ? 'admin_reclaim' : 'transfer_in',
        amount,
        credit: amount,
        debit: 0,
        openingBalance: rOpen,
        closingBalance: rClose,
        status: 'completed',
        remarks,
        actorId: actor.id,
        actorUsername: actor.username,
        createdAt: now,
      },
      {
        id: genId('TXN'),
        userId: sender.id,
        username: sender.username,
        userRole: sender.role,
        parentAdminId: sender.parentAdminId || null,
        senderId: sender.id,
        senderUsername: sender.username,
        receiverId: receiver.id,
        receiverUsername: receiver.username,
        type: isAdminToOwnUser ? 'admin_distribution' : isOwnUserToAdmin ? 'admin_debit' : 'transfer_out',
        amount,
        credit: 0,
        debit: amount,
        openingBalance: sOpen,
        closingBalance: sClose,
        status: 'completed',
        remarks,
        actorId: actor.id,
        actorUsername: actor.username,
        createdAt: now,
      }
    );
    pushActivity(state, {
      actorId: actor.id,
      actorUsername: actor.username,
      actorRole: actor.role,
      action: 'ADMIN_TRANSFER',
      targetType: 'transfer',
      targetId: transfer.id,
      targetLabel: `${sender.username} -> ${receiver.username}`,
      details: `Transferred ${amount.toLocaleString()} virtual credits from ${sender.username} to ${receiver.username}.`,
    });
    saveStore(state);
    return { ok: true, transfer };
  }

  if (method === 'GET' && path === '/admin/transfers') {
    const actor = getAdminActor(state);
    const scopeIds = getScopedUserIdsForAdmin(state, actor);
    let list = isSuperAdminRole(actor)
      ? [...state.transfers]
      : state.transfers.filter((t) => scopeIds.has(t.senderId) || scopeIds.has(t.receiverId));
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.senderUsername.toLowerCase().includes(q) ||
          t.receiverUsername.toLowerCase().includes(q)
      );
    }
    list = filterByDateRange(list, mergedParams.dateFrom || mergedParams.from, mergedParams.dateTo || mergedParams.to);
    return { ok: true, ...paginate(list, mergedParams, 20) };
  }

  if (method === 'GET' && (path === '/admin/transactions' || path === '/admin/account-statement')) {
    const actor = getAdminActor(state);
    const scopeIds = getScopedUserIdsForAdmin(state, actor);
    let list = isSuperAdminRole(actor)
      ? [...state.transactions]
      : state.transactions.filter((t) => scopeIds.has(t.userId));

    const category = cleanText(mergedParams.category, 32).toLowerCase();
    if (category === 'superadmin_to_admin') {
      list = list.filter((t) => classifyReportCategory(t) === 'superadmin_to_admin');
    } else if (category === 'admin_to_user') {
      list = list.filter((t) => classifyReportCategory(t) === 'admin_to_user');
    } else if (category === 'user_activity') {
      list = list.filter((t) => classifyReportCategory(t) === 'user_activity');
    }

    let selectedUser = null;
    if (mergedParams.userId && mergedParams.userId !== 'all') {
      if (!isSuperAdminRole(actor) && !scopeIds.has(mergedParams.userId)) {
        throw apiError(403, 'Not authorized to view this account statement.');
      }
      if (category === 'admin_to_user') {
        // Allow filtering by either the parent Admin OR the assigned User
        list = list.filter(
          (t) =>
            t.userId === mergedParams.userId ||
            t.parentAdminId === mergedParams.userId ||
            t.senderId === mergedParams.userId ||
            t.receiverId === mergedParams.userId
        );
      } else {
        list = list.filter((t) => t.userId === mergedParams.userId);
      }
      const foundU = state.users.find((u) => u.id === mergedParams.userId);
      if (foundU) selectedUser = sanitizeUser(foundU);
    }
    if (mergedParams.type && mergedParams.type !== 'all') {
      list = list.filter((t) => t.type === mergedParams.type);
    }
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.username.toLowerCase().includes(q) ||
          String(t.senderUsername || '').toLowerCase().includes(q) ||
          String(t.receiverUsername || '').toLowerCase().includes(q) ||
          String(t.type || '').toLowerCase().includes(q) ||
          String(t.remarks || '').toLowerCase().includes(q)
      );
    }
    list = filterByDateRange(list, mergedParams.dateFrom || mergedParams.from, mergedParams.dateTo || mergedParams.to);
    const totalCredit = roundMoney(list.reduce((s, t) => s + Number(t.credit || 0), 0));
    const totalDebit = roundMoney(list.reduce((s, t) => s + Number(t.debit || 0), 0));
    return {
      ok: true,
      selectedUser,
      summary: { totalCredit, totalDebit, net: roundMoney(totalCredit - totalDebit) },
      ...paginate(list, mergedParams, 25),
    };
  }

  if (method === 'GET' && path === '/admin/withdrawals') {
    const actor = getAdminActor(state);
    const scopeIds = getScopedUserIdsForAdmin(state, actor);
    let list = isSuperAdminRole(actor)
      ? [...state.withdrawals]
      : state.withdrawals.filter((w) => scopeIds.has(w.userId));
    if (mergedParams.status && mergedParams.status !== 'all') {
      list = list.filter((w) => w.status === mergedParams.status);
    }
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter(
        (w) =>
          w.id.toLowerCase().includes(q) ||
          w.username.toLowerCase().includes(q) ||
          w.fullName.toLowerCase().includes(q)
      );
    }
    return { ok: true, ...paginate(list, mergedParams, 20) };
  }

  const wdrMatch = path.match(/^\/admin\/withdrawals\/([^/]+)\/status$/);
  if (method === 'PATCH' && wdrMatch) {
    const actor = getAdminActor(state);
    const item = state.withdrawals.find((w) => w.id === wdrMatch[1]);
    if (!item) throw apiError(404, 'Withdrawal record not found.');
    const scopeIds = getScopedUserIdsForAdmin(state, actor);
    if (!isSuperAdminRole(actor) && !scopeIds.has(item.userId)) {
      throw apiError(403, 'Not authorized to review this withdrawal.');
    }
    const nextStatus = body?.status === 'approved' ? 'approved' : 'rejected';
    item.status = nextStatus;
    item.adminRemarks = cleanText(body?.adminRemarks || '', 180);
    item.reviewedBy = actor.username;
    item.reviewedAt = now;
    pushActivity(state, {
      actorId: actor.id,
      actorUsername: actor.username,
      actorRole: actor.role,
      action: nextStatus === 'approved' ? 'WITHDRAWAL_APPROVED' : 'WITHDRAWAL_REJECTED',
      targetType: 'withdrawal',
      targetId: item.id,
      targetLabel: item.username,
      details: `${nextStatus} simulated withdrawal ${item.id} (${item.amount}).`,
    });
    saveStore(state);
    return { ok: true, item };
  }

  if (method === 'GET' && path === '/admin/bets') {
    const actor = getAdminActor(state);
    const scopeIds = getScopedUserIdsForAdmin(state, actor);
    let list = isSuperAdminRole(actor)
      ? [...state.bets]
      : state.bets.filter((b) => scopeIds.has(b.userId));
    if (mergedParams.status && mergedParams.status !== 'all') list = list.filter((b) => b.status === mergedParams.status);
    if (mergedParams.side && mergedParams.side !== 'all') list = list.filter((b) => b.side === mergedParams.side);
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter(
        (b) =>
          b.username.toLowerCase().includes(q) ||
          b.eventName.toLowerCase().includes(q) ||
          b.selection.toLowerCase().includes(q)
      );
    }
    return { ok: true, ...paginate(list, mergedParams, 20) };
  }

  if (method === 'GET' && path === '/admin/casino-results') {
    const actor = getAdminActor(state);
    const scopeIds = getScopedUserIdsForAdmin(state, actor);
    let list = isSuperAdminRole(actor)
      ? [...state.casinoResults]
      : state.casinoResults.filter((c) => scopeIds.has(c.userId));
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter(
        (c) =>
          c.username.toLowerCase().includes(q) ||
          c.gameName.toLowerCase().includes(q) ||
          c.recordedResult.toLowerCase().includes(q)
      );
    }
    return { ok: true, ...paginate(list, mergedParams, 20) };
  }

  if (method === 'GET' && path === '/admin/settings') {
    return { ok: true, settings: state.settings };
  }

  if (method === 'PUT' && path === '/admin/settings') {
    const actor = getAdminActor(state);
    state.settings = { ...state.settings, ...(body || {}) };
    pushActivity(state, {
      actorId: actor.id,
      actorUsername: actor.username,
      actorRole: actor.role,
      action: 'SETTINGS_UPDATED',
      targetType: 'settings',
      targetId: 'global',
      targetLabel: 'Platform Settings',
      details: 'Updated global virtual platform settings.',
    });
    saveStore(state);
    return { ok: true, settings: state.settings };
  }

  if (method === 'PUT' && path === '/admin/button-values') {
    const actor = getAdminActor(state);
    if (Array.isArray(body?.buttonValues) && body.buttonValues.length > 0) {
      state.settings.buttonValues = body.buttonValues;
    }
    pushActivity(state, {
      actorId: actor.id,
      actorUsername: actor.username,
      actorRole: actor.role,
      action: 'BUTTON_VALUES_UPDATED',
      targetType: 'settings',
      targetId: 'button-values',
      targetLabel: 'Stake Button Values',
      details: 'Updated quick stake preset buttons.',
    });
    saveStore(state);
    return { ok: true, settings: state.settings };
  }

  if (method === 'GET' && path === '/admin/activity-logs') {
    const actor = getAdminActor(state);
    const scopeIds = getScopedUserIdsForAdmin(state, actor);
    let list = isSuperAdminRole(actor)
      ? [...state.activityLogs]
      : state.activityLogs.filter((l) => l.actorId === actor.id || scopeIds.has(l.targetId));
    if (mergedParams.search) {
      const q = String(mergedParams.search).toLowerCase();
      list = list.filter(
        (l) =>
          String(l.action || '').toLowerCase().includes(q) ||
          String(l.actorUsername || '').toLowerCase().includes(q) ||
          String(l.targetLabel || '').toLowerCase().includes(q) ||
          String(l.details || '').toLowerCase().includes(q)
      );
    }
    list = filterByDateRange(list, mergedParams.dateFrom || mergedParams.from, mergedParams.dateTo || mergedParams.to);
    return { ok: true, ...paginate(list, mergedParams, 25) };
  }

  return { ok: true };
}
