import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Ban,
  Calendar,
  Clock,
  Layers,
  MoreVertical,
  Plus,
  Search,
  User,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import apiClient, { generateIdempotencyKey, getApiErrorMessage } from '../../services/apiClient';
// import { useAuth } from '../../context/AuthContext';
import { formatDateTimeShort } from '../../utils/formatters';
import RegistrationAreaChart from '../../components/admin/RegistrationAreaChart';
import AdminConfirmDialog from '../../components/admin/AdminConfirmDialog';
import AccountActionMenu from '../../components/admin/AccountActionMenu';

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

const WAVE_GRADIENTS = {
  blue: ['#93c5fd', '#dbeafe'],
  green: ['#86efac', '#dcfce7'],
  red: ['#fca5a5', '#fee2e2'],
  purple: ['#d8b4fe', '#f3e8ff'],
  yellow: ['#fde047', '#fef9c3'],
  cyan: ['#67e8f9', '#cffafe'],
  violet: ['#e9d5ff', '#f5f3ff'],
};

function StatCardWave({ tone, id }) {
  const [startColor, endColor] = WAVE_GRADIENTS[tone] || WAVE_GRADIENTS.blue;
  const gradId = `szSaWave-${tone}-${id}`;
  return (
    <svg
      className="sz-sa-stat-wave"
      viewBox="0 0 110 48"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={startColor} stopOpacity="0.42" />
          <stop offset="100%" stopColor={endColor} stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <path
        d="M14 48 C42 44, 58 28, 84 14 C96 7, 104 6, 110 9 L110 48 Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  // const { user, isSuperAdmin, refreshMe } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // All Accounts table state
  const [accounts, setAccounts] = useState([]);
  const [tableSearch, setTableSearch] = useState('');
  const [tableRoleFilter, setTableRoleFilter] = useState('all');
  const [tableStatusFilter, setTableStatusFilter] = useState('all');
  const [tableFeedback, setTableFeedback] = useState('');
  const [openMenu, setOpenMenu] = useState(null); // { user, anchorEl }

  // Account action modals (matching AdminUsersPage)
  const [profileModal, setProfileModal] = useState(null);
  const [editModal, setEditModal] = useState(null);
  const [fundModal, setFundModal] = useState(null);
  const [resetPwdModal, setResetPwdModal] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [blockReason, setBlockReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Fund Transfer state
  const [qtQuery, setQtQuery] = useState('');
  const [qtVerifiedUser, setQtVerifiedUser] = useState(null);
  const [qtAmount, setQtAmount] = useState('');
  const [qtError, setQtError] = useState('');
  const [qtSuccess, setQtSuccess] = useState('');
  const [qtSubmitting, setQtSubmitting] = useState(false);
  const [pendingTransfer, setPendingTransfer] = useState(null);
  const transferCardRef = useRef(null);

  const closeActionMenu = useCallback(() => setOpenMenu(null), []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, usersRes] = await Promise.all([
        apiClient.get('/admin/dashboard', { params: { days: 7 } }),
        apiClient.get('/admin/users', { params: { limit: 200 } }),
      ]);
      if (dashRes.data?.ok) {
        setData(dashRes.data);
      }
      if (usersRes.data?.ok) {
        setAccounts(usersRes.data.items || []);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const isSuperView = data?.viewerRole ? data.viewerRole === 'superadmin' : isSuperAdmin;
  const metrics = data?.metrics || {};
  const chartSeries = useMemo(() => data?.chartSeries || [], [data]);

  // Real Recent Activity from stored registrations & credit transfers
  const recentActivityItems = useMemo(() => {
    const items = [];
    const recentUsers = data?.recentUsers || [];
    const reports = data?.reports || {};
    const creditEntries = [
      ...(reports.adminToUser || []),
      ...(reports.superAdminToAdmin || []),
    ];

    recentUsers.slice(0, 3).forEach((u) => {
      items.push({
        id: `usr-${u.id}`,
        kind: 'registration',
        title: u.role === 'admin' ? 'New admin registered' : 'New user registered',
        username: u.username,
        detailPrefix: '',
        detailSuffix: ` (${u.fullName})`,
        createdAt: u.createdAt,
      });
    });

    creditEntries.slice(0, 3).forEach((tx) => {
      const amount = Number(tx.credit || tx.debit || 0);
      items.push({
        id: `tx-${tx.id}`,
        kind: 'credit',
        title: tx.type === 'superadmin_allocation' ? 'Credits allocated' : 'Credits distributed',
        username: tx.username,
        detailPrefix: `${formatNum(amount)} credits · `,
        detailSuffix: '',
        createdAt: tx.createdAt,
      });
    });

    return items
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .slice(0, 2);
  }, [data]);

  // Filtered accounts for the Dashboard All Accounts table
  const filteredAccounts = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (isSuperView && tableRoleFilter !== 'all' && acc.role !== tableRoleFilter) {
        return false;
      }
      if (tableStatusFilter !== 'all' && acc.status !== tableStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(acc.id || '').toLowerCase().includes(q) ||
        String(acc.username || '').toLowerCase().includes(q) ||
        String(acc.fullName || '').toLowerCase().includes(q) ||
        String(acc.mobile || '').toLowerCase().includes(q) ||
        String(acc.email || '').toLowerCase().includes(q) ||
        String(acc.parentAdminUsername || '').toLowerCase().includes(q)
      );
    });
  }, [accounts, isSuperView, tableRoleFilter, tableStatusFilter, tableSearch]);

  async function handleQuickCheck() {
    setQtError('');
    setQtSuccess('');
    setQtVerifiedUser(null);
    const q = qtQuery.trim().toLowerCase();
    if (!q) {
      setQtError('Enter a User ID or username first.');
      return;
    }

    try {
      const res = await apiClient.get('/admin/users', { params: { search: q, limit: 50 } });
      const list = res.data?.items || accounts;
      const found = list.find(
        (u) => u.id.toLowerCase() === q || u.username.toLowerCase() === q
      );
      if (!found) {
        setQtError('No matching account found in your scope.');
        return;
      }
      if (user && found.id === user.id) {
        setQtError('Cannot transfer credits to your own account.');
        return;
      }
      if (found.status === 'blocked') {
        setQtError('Account is blocked and cannot receive credits.');
        return;
      }
      setQtVerifiedUser(found);
    } catch (err) {
      setQtError(getApiErrorMessage(err, 'Unable to verify account.'));
    }
  }

  function handleTransferSubmit(e) {
    e.preventDefault();
    setQtError('');
    setQtSuccess('');

    if (!qtVerifiedUser) {
      setQtError('Click Check to verify the recipient first.');
      return;
    }

    const amt = Number(qtAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setQtError('Enter a valid positive transfer amount.');
      return;
    }

    if (!isSuperView && user && amt > Number(user.virtualBalance || 0)) {
      setQtError(
        `Insufficient virtual credits. Available balance: ${formatNum(user.virtualBalance)}.`
      );
      return;
    }

    setPendingTransfer({
      recipient: qtVerifiedUser,
      amount: amt,
    });
  }

  async function executeConfirmedTransfer() {
    if (!pendingTransfer || qtSubmitting) return;
    const { recipient, amount } = pendingTransfer;

    setQtSubmitting(true);
    setQtError('');
    setQtSuccess('');

    try {
      const remarkText = isSuperView
        ? `Super Admin credit allocation to ${recipient.username}`
        : `Fund transfer from ${user?.username} to ${recipient.username}`;

      if (isSuperView) {
        const res = await apiClient.post('/admin/funds/adjust', {
          userId: recipient.id,
          operation: 'credit',
          amount,
          remarks: remarkText,
          idempotencyKey: generateIdempotencyKey('qt-sa'),
        });
        if (res.data?.ok) {
          setQtSuccess(`Transferred ${formatNum(amount)} credits to ${recipient.fullName}.`);
          setQtAmount('');
          if (res.data.user) setQtVerifiedUser(res.data.user);
          setPendingTransfer(null);
          await Promise.all([loadDashboard(), refreshMe({ silent: true })]);
        }
      } else {
        const res = await apiClient.post('/admin/funds/transfer', {
          senderId: user.id,
          receiverId: recipient.id,
          amount,
          remarks: remarkText,
          idempotencyKey: generateIdempotencyKey('qt-adm'),
        });
        if (res.data?.ok) {
          setQtSuccess(`Transferred ${formatNum(amount)} credits to ${recipient.fullName}.`);
          setQtAmount('');
          if (res.data.receiver) setQtVerifiedUser(res.data.receiver);
          setPendingTransfer(null);
          await Promise.all([loadDashboard(), refreshMe({ silent: true })]);
        }
      }
    } catch (err) {
      setQtError(getApiErrorMessage(err, 'Transfer failed.'));
      setPendingTransfer(null);
    } finally {
      setQtSubmitting(false);
    }
  }

  async function openViewProfile(u) {
    setOpenMenu(null);
    setProfileModal({ loading: true, user: u });
    try {
      const { data: resData } = await apiClient.get(`/admin/users/${u.id}`);
      if (resData?.ok) setProfileModal({ loading: false, ...resData });
    } catch (err) {
      setProfileModal(null);
      setError(getApiErrorMessage(err, 'Failed to load profile.'));
    }
  }

  function openEditUser(u) {
    setOpenMenu(null);
    setEditModal({
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      email: u.email,
      mobile: u.mobile,
      status: u.status,
      fundTransferEnabled: u.fundTransferEnabled,
      withdrawalEnabled: u.withdrawalEnabled,
    });
  }

  async function submitEditUser() {
    if (!editModal) return;
    setActionBusy(true);
    setError('');
    try {
      const { data: resData } = await apiClient.patch(`/admin/users/${editModal.id}`, {
        fullName: editModal.fullName,
        email: editModal.email,
        mobile: editModal.mobile,
        status: editModal.status,
        fundTransferEnabled: editModal.fundTransferEnabled,
        withdrawalEnabled: editModal.withdrawalEnabled,
      });
      if (resData?.ok) {
        setTableFeedback(`Updated account ${editModal.username}.`);
        setEditModal(null);
        await loadDashboard();
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update account.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function submitFundAdjust() {
    if (!fundModal) return;
    setActionBusy(true);
    setError('');
    try {
      const { data: resData } = await apiClient.post('/admin/funds/adjust', {
        userId: fundModal.user.id,
        operation: fundModal.operation,
        amount: Number(fundModal.amount),
        remarks: fundModal.remarks,
        idempotencyKey: generateIdempotencyKey('adm-adj'),
      });
      if (resData?.ok) {
        setTableFeedback(
          `${fundModal.operation === 'credit' ? 'Added' : 'Deducted'} ${formatNum(
            fundModal.amount
          )} virtual credits for ${fundModal.user.username}.`
        );
        setFundModal(null);
        await Promise.all([loadDashboard(), refreshMe({ silent: true })]);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Fund adjustment failed.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function submitResetPassword() {
    if (!resetPwdModal) return;
    setActionBusy(true);
    setError('');
    try {
      const { data: resData } = await apiClient.post(
        `/admin/users/${resetPwdModal.user.id}/reset-password`,
        {
          newPassword: resetPwdModal.newPassword || undefined,
          newTransactionPassword: resetPwdModal.newTransactionPassword || undefined,
        }
      );
      if (resData?.ok) {
        setTableFeedback(
          `Password updated for ${resetPwdModal.user.username} and existing sessions invalidated.`
        );
        setResetPwdModal(null);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Password reset failed.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function executeConfirmAction() {
    if (!confirmState) return;
    setActionBusy(true);
    setError('');
    try {
      if (confirmState.type === 'block') {
        await apiClient.post(`/admin/users/${confirmState.user.id}/block`, {
          reason: blockReason.trim() || 'Restricted by administrator',
        });
        setTableFeedback(
          `Blocked ${confirmState.user.username} and invalidated active sessions.`
        );
      } else if (confirmState.type === 'unblock') {
        await apiClient.post(`/admin/users/${confirmState.user.id}/unblock`);
        setTableFeedback(`Unblocked ${confirmState.user.username}.`);
      } else if (confirmState.type === 'perm-transfer') {
        await apiClient.post(`/admin/users/${confirmState.user.id}/permissions`, {
          fundTransferEnabled: confirmState.nextValue,
        });
        setTableFeedback(
          `${confirmState.nextValue ? 'Enabled' : 'Disabled'} Fund Transfer for ${confirmState.user.username}.`
        );
      } else if (confirmState.type === 'perm-withdrawal') {
        await apiClient.post(`/admin/users/${confirmState.user.id}/permissions`, {
          withdrawalEnabled: confirmState.nextValue,
        });
        setTableFeedback(
          `${confirmState.nextValue ? 'Enabled' : 'Disabled'} Simulated Withdrawal for ${confirmState.user.username}.`
        );
      }
      setConfirmState(null);
      setBlockReason('');
      await loadDashboard();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Administrative action failed.'));
      setConfirmState(null);
    } finally {
      setActionBusy(false);
    }
  }

  // 8 Statistics Cards (4 Columns x 2 Rows)
  const superAdminStats = [
    {
      label: 'Total Admins',
      value: formatNum(metrics.totalAdmins),
      tone: 'blue',
      icon: Users,
      to: '/admin/users',
    },
    {
      label: 'Total Users',
      value: formatNum(metrics.totalUsers),
      tone: 'green',
      icon: UserPlus,
      to: '/admin/users',
    },
    {
      label: 'Blocked Users',
      value: formatNum(metrics.blockedUsers),
      tone: 'red',
      icon: Ban,
      to: '/admin/blocked-users',
    },
    {
      label: 'Allocated Credits',
      value: formatNum(metrics.totalVirtualCreditsAllocated),
      tone: 'purple',
      icon: Layers,
      to: '/admin/reports/superadmin-credits',
    },
    {
      label: 'Distributed Credits',
      value: formatNum(metrics.totalDistributedCredits),
      tone: 'yellow',
      icon: Layers,
      to: '/admin/reports/admin-transfers',
    },
    {
      label: 'Remaining Admin Credits',
      value: formatNum(metrics.totalRemainingAdminCredits),
      tone: 'cyan',
      icon: Wallet,
      to: '/admin/reports/admin-hierarchy',
    },
    {
      label: 'Total Transfers',
      value: formatNum(metrics.totalVirtualTransfers),
      tone: 'blue',
      icon: ArrowLeftRight,
      to: '/admin/transfer-history',
    },
    {
      label: 'Active Accounts',
      value: formatNum(metrics.activeUsers),
      tone: 'violet',
      icon: UserCheck,
      to: '/admin/active-users',
    },
  ];

  const subAdminStats = [
    {
      label: 'Assigned Users',
      value: formatNum(metrics.totalUsers),
      tone: 'blue',
      icon: Users,
      to: '/admin/users',
    },
    {
      label: 'Active Users',
      value: formatNum(metrics.activeUsers),
      tone: 'green',
      icon: UserPlus,
      to: '/admin/active-users',
    },
    {
      label: 'Blocked Users',
      value: formatNum(metrics.blockedUsers),
      tone: 'red',
      icon: Ban,
      to: '/admin/blocked-users',
    },
    {
      label: 'Credits Received',
      value: formatNum(metrics.adminReceivedCredits),
      tone: 'purple',
      icon: Layers,
      to: '/admin/reports/superadmin-credits',
    },
    {
      label: 'Credits Distributed',
      value: formatNum(metrics.adminDistributedCredits),
      tone: 'yellow',
      icon: Layers,
      to: '/admin/reports/admin-transfers',
    },
    {
      label: 'Remaining Admin Credits',
      value: formatNum(metrics.adminRemainingCredits),
      tone: 'cyan',
      icon: Wallet,
      to: '/admin/fund-transfer',
    },
    {
      label: 'Total Transfers',
      value: formatNum(metrics.totalVirtualTransfers),
      tone: 'blue',
      icon: ArrowLeftRight,
      to: '/admin/transfer-history',
    },
    {
      label: 'Total Registrations',
      value: formatNum(metrics.totalUsers),
      tone: 'violet',
      icon: UserCheck,
      to: '/admin/users',
    },
  ];

  const statCards = isSuperView ? superAdminStats : subAdminStats;

  return (
    <div className="sz-adm-page sz-sa-page">
      {/* Dashboard Heading Row */}
      <div className="sz-sa-head-row">
        <div className="sz-sa-title-lockup">
          <Users size={26} strokeWidth={2} className="sz-sa-title-ico" aria-hidden="true" />
          <h1 className="sz-sa-heading">{isSuperView ? 'Super Admin' : 'Admin'}</h1>
        </div>

        <div className="sz-sa-head-actions">
          {isSuperView && (
            <Link
              to="/admin/create-user?role=admin"
              className="sz-sa-btn-white text-decoration-none"
            >
              <UserPlus size={16} strokeWidth={2} />
              <span>Create Admin</span>
            </Link>
          )}
          <Link
            to="/admin/create-user?role=user"
            className="sz-sa-btn-primary text-decoration-none"
          >
            <Plus size={16} strokeWidth={2.2} />
            <span>Create User</span>
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>}

      {/* Main Two-Column Dashboard Grid (Row 1: Chart + Fund Transfer | Row 2: 8 Stats Cards + Recent Activity) */}
      <div className="sz-sa-dashboard-grid">
        {/* Row 1 Left: Account Registrations (Last 7 Days) */}
        <section className="sz-sa-card sz-sa-chart-card">
          <div className="sz-sa-chart-head">
            <div className="sz-sa-card-title-group">
              <Users size={20} strokeWidth={2} className="sz-sa-card-ico" aria-hidden="true" />
              <div>
                <h2 className="sz-sa-card-title">Account Registrations (Last 7 Days)</h2>
                <div className="sz-sa-card-sub">Daily new account registrations trend</div>
              </div>
            </div>

            <div className="sz-sa-chart-legend">
              <span className="sz-sa-legend-dot" />
              <span>Registrations</span>
            </div>
          </div>

          <div className="sz-sa-chart-body">
            {loading ? (
              <div className="sz-adm-skeleton" style={{ height: 224 }} />
            ) : (
              <RegistrationAreaChart data={chartSeries} />
            )}
          </div>
        </section>

        {/* Row 1 Right: Fund Transfer Panel */}
        <aside className="sz-sa-card sz-sa-transfer-card" ref={transferCardRef}>
          <div className="sz-sa-card-title-group mb-3">
            <ArrowLeftRight
              size={20}
              strokeWidth={2}
              className="sz-sa-card-ico"
              aria-hidden="true"
            />
            <h2 className="sz-sa-card-title">Fund Transfer</h2>
          </div>

          <form className="sz-sa-transfer-form" onSubmit={handleTransferSubmit}>
            <div>
              <label className="sz-sa-field-label" htmlFor="sa-qt-user-id">
                User ID<span className="sz-sa-req">*</span>
              </label>
              <div className="sz-sa-check-row">
                <div className="sz-sa-input-box">
                  <User size={16} strokeWidth={1.9} className="sz-sa-input-ico" />
                  <input
                    id="sa-qt-user-id"
                    type="text"
                    placeholder="admin01 or user0101"
                    value={qtQuery}
                    onChange={(e) => {
                      setQtQuery(e.target.value);
                      setQtVerifiedUser(null);
                      setQtError('');
                      setQtSuccess('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !qtVerifiedUser) {
                        e.preventDefault();
                        handleQuickCheck();
                      }
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="sz-sa-check-btn"
                  onClick={handleQuickCheck}
                >
                  Check
                </button>
              </div>

              {qtVerifiedUser && (
                <div className="sz-sa-verified-inline">{qtVerifiedUser.fullName}</div>
              )}
            </div>

            <div>
              <label className="sz-sa-field-label" htmlFor="sa-qt-amount">
                Transfer Amount<span className="sz-sa-req">*</span>
              </label>
              <div className="sz-sa-amount-box">
                <span className="sz-sa-rupee">₹</span>
                <input
                  id="sa-qt-amount"
                  type="number"
                  min={1}
                  step="0.01"
                  placeholder="Enter Amount"
                  value={qtAmount}
                  onChange={(e) => {
                    setQtAmount(e.target.value);
                    setQtError('');
                    setQtSuccess('');
                  }}
                />
              </div>
            </div>

            {qtError && <div className="sz-sa-transfer-msg is-error">{qtError}</div>}
            {qtSuccess && <div className="sz-sa-transfer-msg is-success">{qtSuccess}</div>}

            <button
              type="submit"
              className="sz-sa-transfer-submit"
              disabled={!qtVerifiedUser || !qtAmount || qtSubmitting}
            >
              <ArrowLeftRight size={17} strokeWidth={2.1} />
              <span>{qtSubmitting ? 'Transferring...' : 'Transfer Fund'}</span>
            </button>
          </form>
        </aside>

        {/* Row 2 Left: 8 Dashboard Statistics Cards (4 Columns x 2 Rows) */}
        <section className="sz-sa-stats-grid" aria-label="Key statistics">
          {statCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                to={card.to}
                className="sz-sa-stat-card text-decoration-none"
              >
                <div className={`sz-sa-stat-icon is-tone-${card.tone}`} aria-hidden="true">
                  <Icon size={22} strokeWidth={2} />
                </div>
                <div className="sz-sa-stat-body">
                  <div className="sz-sa-stat-label">{card.label}</div>
                  <div className="sz-sa-stat-value">{loading ? '—' : card.value}</div>
                </div>
                <StatCardWave tone={card.tone} id={index} />
              </Link>
            );
          })}
        </section>

        {/* Row 2 Right: Recent Activity Panel */}
        <section className="sz-sa-card sz-sa-activity-card">
          <div className="sz-sa-activity-head">
            <div className="sz-sa-card-title-group">
              <Clock size={19} strokeWidth={2} className="sz-sa-card-ico" aria-hidden="true" />
              <h2 className="sz-sa-card-title">Recent Activity</h2>
            </div>

            <Link
              to="/admin/account-statement"
              className="sz-sa-view-all text-decoration-none"
            >
              <span>View All</span>
              <ArrowRight size={15} strokeWidth={2.2} />
            </Link>
          </div>

          <div className="sz-sa-activity-list">
            {loading ? (
              <div className="sz-adm-skeleton" style={{ height: 132 }} />
            ) : recentActivityItems.length === 0 ? (
              <div className="sz-sa-activity-empty">No recent account or credit activity yet.</div>
            ) : (
              recentActivityItems.map((item) => (
                <div key={item.id} className="sz-sa-activity-item">
                  <div className="sz-sa-activity-left">
                    <span
                      className={`sz-sa-activity-ico ${
                        item.kind === 'registration' ? 'is-green' : 'is-blue'
                      }`}
                      aria-hidden="true"
                    >
                      {item.kind === 'registration' ? (
                        <UserPlus size={18} strokeWidth={2} />
                      ) : (
                        <ArrowLeftRight size={18} strokeWidth={2} />
                      )}
                    </span>

                    <div className="sz-sa-activity-info">
                      <div className="sz-sa-activity-title">{item.title}</div>
                      <div className="sz-sa-activity-desc">
                        {item.detailPrefix && <span>{item.detailPrefix}</span>}
                        <Link
                          to={`/admin/users?search=${encodeURIComponent(item.username || '')}`}
                          className="sz-sa-activity-user text-decoration-none"
                        >
                          {item.username}
                          {item.detailSuffix}
                        </Link>
                      </div>
                    </div>
                  </div>

                  <div className="sz-sa-activity-time">
                    <Calendar size={14} strokeWidth={2} />
                    <span>{formatDateTimeShort(item.createdAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Row 3: All Accounts Table (Replaces Quick Actions) */}
      <section className="sz-sa-card sz-sa-accounts-card">
        <div className="sz-sa-accounts-head">
          <div className="sz-sa-card-title-group">
            <Users size={20} strokeWidth={2} className="sz-sa-card-ico" aria-hidden="true" />
            <div>
              <h2 className="sz-sa-card-title">
                {isSuperView ? 'All Accounts' : 'My Assigned Users'} ({filteredAccounts.length})
              </h2>
            </div>
          </div>

          <div className="sz-sa-accounts-tools">
            <div className="sz-sa-table-search">
              <Search size={15} className="sz-sa-input-ico" />
              <input
                type="text"
                placeholder="Search ID, username, name, mobile..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                aria-label="Filter accounts table"
              />
            </div>

            {isSuperView && (
              <select
                className="sz-sa-table-select"
                value={tableRoleFilter}
                onChange={(e) => setTableRoleFilter(e.target.value)}
                aria-label="Filter by role"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admins Only</option>
                <option value="user">Users Only</option>
              </select>
            )}

            <select
              className="sz-sa-table-select"
              value={tableStatusFilter}
              onChange={(e) => setTableStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="blocked">Blocked Only</option>
            </select>

            <Link to="/admin/users" className="sz-sa-view-all text-decoration-none">
              <span>Manage All</span>
              <ArrowRight size={15} strokeWidth={2.2} />
            </Link>
          </div>
        </div>

        {tableFeedback && (
          <div className="px-3 pt-3">
            <div className="alert alert-success py-2 px-3 small mb-0 d-flex justify-content-between align-items-center">
              <span>{tableFeedback}</span>
              <button
                type="button"
                className="btn-close btn-sm"
                aria-label="Close feedback"
                onClick={() => setTableFeedback('')}
              />
            </div>
          </div>
        )}

        <div className="table-responsive">
          <table className="sz-adm-table sz-sa-accounts-table">
            <thead>
              <tr>
                <th className="sz-sa-srno-col">Sr. No.</th>
                <th>Account ID</th>
                <th>Username</th>
                {isSuperView && <th>Role / Admin</th>}
                <th>Full Name</th>
                <th>Mobile</th>
                <th className="text-end">Virtual Balance</th>
                <th>Status</th>
                <th>Registered</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isSuperView ? 10 : 9} className="text-center py-4 text-secondary">
                    Loading accounts...
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={isSuperView ? 10 : 9} className="text-center py-4 text-secondary">
                    No matching accounts found.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc, idx) => (
                  <tr key={acc.id}>
                    <td className="sz-sa-srno-col fw-semibold text-secondary">{idx + 1}</td>
                    <td className="text-nowrap">{acc.id}</td>
                    <td className="fw-bold text-dark text-nowrap">{acc.username}</td>
                    {isSuperView && (
                      <td className="text-nowrap">
                        <span className={`sz-adm-role-tag is-${acc.role}`}>
                          {acc.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                        {acc.parentAdminUsername && (
                          <span className="sz-adm-meta ms-1">· {acc.parentAdminUsername}</span>
                        )}
                      </td>
                    )}
                    <td className="text-nowrap">{acc.fullName}</td>
                    <td className="text-nowrap">{acc.mobile || '—'}</td>
                    <td className="text-end fw-bold text-dark text-nowrap">
                      {formatNum(acc.virtualBalance)}
                    </td>
                    <td className="text-nowrap">
                      <span className={`sz-adm-status is-${acc.status}`}>
                        {acc.status === 'active' ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="text-nowrap">{formatDateTimeShort(acc.createdAt)}</td>
                    <td className="text-end text-nowrap">
                      <button
                        type="button"
                        className="sz-adm-icon-btn"
                        aria-label={`Actions for ${acc.username}`}
                        aria-expanded={openMenu?.user?.id === acc.id}
                        onClick={(e) => {
                          const anchorEl = e.currentTarget;
                          setOpenMenu((cur) =>
                            cur?.user?.id === acc.id ? null : { user: acc, anchorEl }
                          );
                        }}
                      >
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Floating Portal Action Menu */}
        <AccountActionMenu
          open={Boolean(openMenu)}
          anchorEl={openMenu?.anchorEl}
          onClose={closeActionMenu}
        >
          {openMenu?.user && (
            <>
              <button type="button" onClick={() => openViewProfile(openMenu.user)}>
                View Profile
              </button>
              <button type="button" onClick={() => openEditUser(openMenu.user)}>
                Edit Account
              </button>
              {openMenu.user.status === 'active' ? (
                <button
                  type="button"
                  className="text-danger"
                  disabled={openMenu.user.role === 'superadmin'}
                  onClick={() => {
                    const target = openMenu.user;
                    setOpenMenu(null);
                    setBlockReason('');
                    setConfirmState({ type: 'block', user: target });
                  }}
                >
                  Block Account
                </button>
              ) : (
                <button
                  type="button"
                  className="text-success"
                  onClick={() => {
                    const target = openMenu.user;
                    setOpenMenu(null);
                    setConfirmState({ type: 'unblock', user: target });
                  }}
                >
                  Unblock User
                </button>
              )}
              <div className="sz-adm-menu-sep" />
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  setFundModal({
                    user: target,
                    operation: 'credit',
                    amount: '',
                    remarks: '',
                  });
                }}
              >
                Add Demo Funds
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  setFundModal({
                    user: target,
                    operation: 'debit',
                    amount: '',
                    remarks: '',
                  });
                }}
              >
                Deduct Demo Funds
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  navigate(`/admin/fund-transfer?receiver=${encodeURIComponent(target.id)}`);
                }}
              >
                Transfer Virtual Funds
              </button>
              <div className="sz-adm-menu-sep" />
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  setConfirmState({
                    type: 'perm-transfer',
                    user: target,
                    nextValue: !target.fundTransferEnabled,
                  });
                }}
              >
                {openMenu.user.fundTransferEnabled
                  ? 'Disable Fund Transfer'
                  : 'Enable Fund Transfer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  setConfirmState({
                    type: 'perm-withdrawal',
                    user: target,
                    nextValue: !target.withdrawalEnabled,
                  });
                }}
              >
                {openMenu.user.withdrawalEnabled
                  ? 'Disable Simulated Withdrawal'
                  : 'Enable Simulated Withdrawal'}
              </button>
              <div className="sz-adm-menu-sep" />
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  navigate(`/admin/account-statement?userId=${encodeURIComponent(target.id)}`);
                }}
              >
                View Account Statement
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  const targetRoute =
                    target.role === 'admin'
                      ? `/admin/reports/superadmin-credits?userId=${encodeURIComponent(target.id)}`
                      : `/admin/reports/user-activity?userId=${encodeURIComponent(target.id)}`;
                  navigate(targetRoute);
                }}
              >
                {openMenu.user.role === 'admin'
                  ? 'View Super Admin Credit Report'
                  : 'View User Activity Report'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = openMenu.user;
                  setOpenMenu(null);
                  setResetPwdModal({
                    user: target,
                    newPassword: '',
                    newTransactionPassword: '',
                  });
                }}
              >
                Reset Password
              </button>
            </>
          )}
        </AccountActionMenu>
      </section>

      {/* Transfer Confirmation Modal */}
      <AdminConfirmDialog
        open={Boolean(pendingTransfer)}
        title="Confirm Virtual Credit Transfer"
        message={
          pendingTransfer
            ? `Transfer ${formatNum(pendingTransfer.amount)} virtual credits to ${pendingTransfer.recipient.fullName} (${pendingTransfer.recipient.username})?`
            : ''
        }
        confirmLabel="Confirm Transfer"
        loading={qtSubmitting}
        onClose={() => !qtSubmitting && setPendingTransfer(null)}
        onConfirm={executeConfirmedTransfer}
      />

      {/* View Profile Dialog */}
      <AdminConfirmDialog
        open={Boolean(profileModal)}
        title={profileModal?.user ? `Profile · ${profileModal.user.username}` : 'User Profile'}
        confirmLabel="Close"
        cancelLabel="Dismiss"
        onConfirm={() => setProfileModal(null)}
        onClose={() => setProfileModal(null)}
        details={
          profileModal?.user
            ? [
                { label: 'User ID', value: profileModal.user.id },
                { label: 'Full Name', value: profileModal.user.fullName },
                { label: 'Email', value: profileModal.user.email },
                { label: 'Mobile', value: profileModal.user.mobile },
                { label: 'Virtual Balance', value: formatNum(profileModal.user.virtualBalance) },
                { label: 'Account Status', value: profileModal.user.status },
                { label: 'Total Credits', value: formatNum(profileModal.stats?.totalCredits || 0) },
                { label: 'Total Debits', value: formatNum(profileModal.stats?.totalDebits || 0) },
                {
                  label: 'Virtual Transfers',
                  value: String(profileModal.stats?.transferCount || 0),
                },
              ]
            : []
        }
      />

      {/* Edit Account Dialog */}
      <AdminConfirmDialog
        open={Boolean(editModal)}
        title={editModal ? `Edit Account · ${editModal.username}` : 'Edit Account'}
        confirmLabel="Save Changes"
        loading={actionBusy}
        onConfirm={submitEditUser}
        onClose={() => setEditModal(null)}
      >
        {editModal && (
          <div className="d-flex flex-column gap-2">
            <div>
              <label className="sz-adm-label">Full Name</label>
              <input
                type="text"
                className="form-control form-control-sm sz-adm-input"
                value={editModal.fullName}
                onChange={(e) => setEditModal((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>
            <div>
              <label className="sz-adm-label">Email</label>
              <input
                type="email"
                className="form-control form-control-sm sz-adm-input"
                value={editModal.email}
                onChange={(e) => setEditModal((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div>
              <label className="sz-adm-label">Mobile Number</label>
              <input
                type="text"
                className="form-control form-control-sm sz-adm-input"
                value={editModal.mobile}
                onChange={(e) => setEditModal((p) => ({ ...p, mobile: e.target.value }))}
              />
            </div>
            <div className="d-flex gap-3 pt-1">
              <label className="form-check small">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={editModal.fundTransferEnabled}
                  onChange={(e) =>
                    setEditModal((p) => ({ ...p, fundTransferEnabled: e.target.checked }))
                  }
                />
                <span className="form-check-label">Fund Transfer Enabled</span>
              </label>
              <label className="form-check small">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={editModal.withdrawalEnabled}
                  onChange={(e) =>
                    setEditModal((p) => ({ ...p, withdrawalEnabled: e.target.checked }))
                  }
                />
                <span className="form-check-label">Sim. Withdrawal Enabled</span>
              </label>
            </div>
          </div>
        )}
      </AdminConfirmDialog>

      {/* Quick Add / Deduct Demo Funds Dialog */}
      <AdminConfirmDialog
        open={Boolean(fundModal)}
        title={
          fundModal
            ? `${fundModal.operation === 'credit' ? 'Add Demo Funds' : 'Deduct Demo Funds'} · ${fundModal.user.username}`
            : ''
        }
        confirmLabel={
          fundModal?.operation === 'credit' ? 'Add Virtual Credits' : 'Deduct Virtual Credits'
        }
        variant={fundModal?.operation === 'debit' ? 'danger' : 'primary'}
        loading={actionBusy}
        details={
          fundModal
            ? [
                { label: 'User', value: `${fundModal.user.fullName} (${fundModal.user.username})` },
                {
                  label: 'Current Virtual Balance',
                  value: formatNum(fundModal.user.virtualBalance),
                },
              ]
            : []
        }
        onConfirm={submitFundAdjust}
        onClose={() => setFundModal(null)}
      >
        {fundModal && (
          <div className="d-flex flex-column gap-2 mt-2">
            <div>
              <label className="sz-adm-label">Virtual Credit Amount</label>
              <input
                type="number"
                min={1}
                step="0.01"
                className="form-control form-control-sm sz-adm-input"
                value={fundModal.amount}
                onChange={(e) => setFundModal((p) => ({ ...p, amount: e.target.value }))}
                placeholder="Enter amount"
              />
            </div>
            <div>
              <label className="sz-adm-label">Remarks</label>
              <input
                type="text"
                className="form-control form-control-sm sz-adm-input"
                value={fundModal.remarks}
                onChange={(e) => setFundModal((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Audit reason / remark"
              />
            </div>
          </div>
        )}
      </AdminConfirmDialog>

      {/* Reset Password Dialog */}
      <AdminConfirmDialog
        open={Boolean(resetPwdModal)}
        title={resetPwdModal ? `Reset Password · ${resetPwdModal.user.username}` : 'Reset Password'}
        message="Updating the login password immediately invalidates active sessions for this user."
        confirmLabel="Reset Password"
        loading={actionBusy}
        onConfirm={submitResetPassword}
        onClose={() => setResetPwdModal(null)}
      >
        {resetPwdModal && (
          <div className="d-flex flex-column gap-2">
            <div>
              <label className="sz-adm-label">New Login Password (min 6 chars)</label>
              <input
                type="password"
                className="form-control form-control-sm sz-adm-input"
                value={resetPwdModal.newPassword}
                onChange={(e) => setResetPwdModal((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="Leave blank to keep existing"
              />
            </div>
            <div>
              <label className="sz-adm-label">New Transaction Password (min 4 chars)</label>
              <input
                type="password"
                className="form-control form-control-sm sz-adm-input"
                value={resetPwdModal.newTransactionPassword}
                onChange={(e) =>
                  setResetPwdModal((p) => ({ ...p, newTransactionPassword: e.target.value }))
                }
                placeholder="Leave blank to keep existing"
              />
            </div>
          </div>
        )}
      </AdminConfirmDialog>

      {/* Block / Unblock / Permission Confirmation Dialog */}
      <AdminConfirmDialog
        open={Boolean(confirmState)}
        title={
          confirmState?.type === 'block'
            ? `Block Account · ${confirmState.user.username}`
            : confirmState?.type === 'unblock'
            ? `Unblock User · ${confirmState.user.username}`
            : confirmState?.type === 'perm-transfer'
            ? `${confirmState.nextValue ? 'Enable' : 'Disable'} Fund Transfer`
            : confirmState?.type === 'perm-withdrawal'
            ? `${confirmState.nextValue ? 'Enable' : 'Disable'} Simulated Withdrawal`
            : 'Confirm Action'
        }
        message={
          confirmState?.type === 'block'
            ? 'Blocking this account immediately revokes active sessions and prevents demo transfers and protected actions.'
            : confirmState?.type === 'unblock'
            ? 'Restore full account access for this user.'
            : confirmState
            ? `Update permission for ${confirmState.user.username} (${confirmState.user.fullName}) and send notification.`
            : ''
        }
        variant={confirmState?.type === 'block' ? 'danger' : 'primary'}
        confirmLabel="Confirm"
        loading={actionBusy}
        onConfirm={executeConfirmAction}
        onClose={() => setConfirmState(null)}
      >
        {confirmState?.type === 'block' && (
          <div className="mt-2">
            <label className="sz-adm-label">Restriction Reason (logged &amp; shown to user)</label>
            <input
              type="text"
              className="form-control form-control-sm sz-adm-input"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="e.g. Temporary review or policy restriction"
            />
          </div>
        )}
      </AdminConfirmDialog>
    </div>
  );
}
