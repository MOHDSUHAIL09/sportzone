import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiChevronDown,
  FiChevronRight,
  FiDownload,
  FiFileText,
  FiShield,
  FiUserPlus,
  FiUsers,
} from 'react-icons/fi';
import apiClient, { getApiErrorMessage } from '../../services/apiClient';
// import { useAuth } from '../../context/AuthContext';
import { formatDateTimeShort } from '../../utils/formatters';
import { downloadCsv } from '../../utils/csvExport';

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export default function AdminHierarchyPage() {
  // const { isSuperAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedAdmins, setExpandedAdmins] = useState({});
  const [adminSubTab, setAdminSubTab] = useState({});

  const loadHierarchy = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/admin/dashboard');
      if (res.data?.ok) {
        setData(res.data);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load hierarchy report.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHierarchy();
  }, [loadHierarchy]);

  const isSuperView = data?.viewerRole ? data.viewerRole === 'superadmin' : isSuperAdmin;
  const adminHierarchy = data?.adminHierarchy || [];
  const allExpanded =
    adminHierarchy.length > 0 && adminHierarchy.every((item) => expandedAdmins[item.admin.id]);
  const myScopeReport = !isSuperView ? adminHierarchy[0] || null : null;

  function toggleAdminExpand(adminId) {
    setExpandedAdmins((prev) => ({ ...prev, [adminId]: !prev[adminId] }));
  }

  function handleExpandAllToggle() {
    if (allExpanded) {
      setExpandedAdmins({});
    } else {
      const next = {};
      adminHierarchy.forEach((item) => {
        next[item.admin.id] = true;
      });
      setExpandedAdmins(next);
    }
  }

  function exportAllAdminsCsv() {
    downloadCsv(
      'sportzone-admin-credit-hierarchy.csv',
      [
        'Admin ID',
        'Admin Username',
        'Full Name',
        'Assigned Users',
        'Received Credits',
        'Distributed Credits',
        'Remaining Credits',
        'Users Current Wallet',
        'Total Bets',
        'Settled Bets',
        'Net User P/L',
        'Status',
      ],
      adminHierarchy.map((item) => [
        item.admin.id,
        item.admin.username,
        item.admin.fullName,
        item.userCount,
        item.receivedCredits,
        item.distributedCredits,
        item.remainingCredits,
        item.totalUserWallet,
        item.report?.totalBets || 0,
        item.report?.settledBets || 0,
        item.report?.netUserPL || 0,
        item.admin.status,
      ])
    );
  }

  function exportSingleAdminReport(item) {
    downloadCsv(
      `sportzone-${item.admin.username}-users-report.csv`,
      [
        'Admin',
        'User ID',
        'Username',
        'Full Name',
        'Credits Assigned',
        'Current Wallet Balance',
        'Total Bets',
        'Open Bets',
        'Won Bets',
        'Lost Bets',
        'Void Bets',
        'Total Staked',
        'Net Bet P/L',
        'Status',
      ],
      item.users.map((u) => [
        item.admin.username,
        u.id,
        u.username,
        u.fullName,
        u.creditsReceived,
        u.virtualBalance,
        u.totalBets,
        u.openBets,
        u.wonBets,
        u.lostBets,
        u.voidBets,
        u.totalStaked,
        u.netBetPL,
        u.status,
      ])
    );
  }

  function renderSeparatedTxTable(rows, emptyMsg, mode) {
    return (
      <div className="table-responsive">
        <table className="sz-adm-table sz-adm-subtable">
          <thead>
            <tr>
              <th>Report ID</th>
              <th>{mode === 'superadmin' ? 'From Super Admin' : mode === 'admin_to_user' ? 'Admin' : 'Source'}</th>
              <th>{mode === 'superadmin' ? 'To Admin' : 'User Account'}</th>
              <th>Type</th>
              <th className="text-end">Credit</th>
              <th className="text-end">Debit</th>
              <th className="text-end">Closing Balance</th>
              <th>Remarks</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-3 text-secondary">
                  {emptyMsg}
                </td>
              </tr>
            ) : (
              rows.map((tx) => (
                <tr key={tx.id}>
                  <td className="sz-adm-tx-id">{tx.id}</td>
                  <td className="small fw-semibold text-dark">
                    {mode === 'admin_to_user'
                      ? tx.credit > 0
                        ? tx.senderUsername || tx.actorUsername
                        : tx.receiverUsername || tx.actorUsername
                      : tx.senderUsername || tx.actorUsername || '—'}
                  </td>
                  <td className="fw-bold sz-adm-cell-strong">{tx.username}</td>
                  <td className="sz-adm-tx-type">{tx.type.replace(/_/g, ' ')}</td>
                  <td className="text-end sz-adm-num sz-adm-val-pos fw-bold">
                    {tx.credit > 0 ? `+${formatNum(tx.credit)}` : '—'}
                  </td>
                  <td className="text-end sz-adm-num sz-adm-val-neg fw-bold">
                    {tx.debit > 0 ? `-${formatNum(tx.debit)}` : '—'}
                  </td>
                  <td className="text-end sz-adm-num fw-bold">{formatNum(tx.closingBalance)}</td>
                  <td className="sz-adm-tx-remarks">{tx.remarks}</td>
                  <td className="text-nowrap small text-secondary">{formatDateTimeShort(tx.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="sz-adm-page">
      <div className="sz-adm-page-head">
        <div>
          <h1 className="sz-adm-page-title">
            {isSuperView ? 'Admin Hierarchy Report' : 'Assigned Users Report'}
          </h1>
          <p className="sz-adm-page-sub">
            {isSuperView
              ? `Expand any Admin row to view assigned Users, wallet balances, and separated reports (${adminHierarchy.length} Admins)`
              : 'Assigned users, virtual wallet balances, and match settlement performance'}
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {isSuperView && (
            <>
              <button
                type="button"
                className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm"
                onClick={handleExpandAllToggle}
                disabled={loading || adminHierarchy.length === 0}
              >
                <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
              <button
                type="button"
                className="sz-adm-btn sz-adm-btn-primary sz-adm-btn-sm"
                onClick={exportAllAdminsCsv}
                disabled={loading || adminHierarchy.length === 0}
              >
                <FiDownload size={14} />
                <span>Export CSV</span>
              </button>
            </>
          )}
          {!isSuperView && myScopeReport && (
            <button
              type="button"
              className="sz-adm-btn sz-adm-btn-primary sz-adm-btn-sm"
              onClick={() => exportSingleAdminReport(myScopeReport)}
              disabled={loading || myScopeReport.users.length === 0}
            >
              <FiDownload size={14} />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>}

      {isSuperView && (
        <div className="sz-adm-panel">
          <div className="sz-adm-panel-head">
            <div className="sz-adm-panel-title-group">
              <span className="sz-adm-panel-ico" aria-hidden="true">
                <FiShield size={18} />
              </span>
              <div>
                <h2 className="sz-adm-panel-title">Admin Accounts &amp; Assigned Users</h2>
                <div className="sz-adm-meta">{adminHierarchy.length} Admin accounts</div>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="sz-adm-table sz-adm-hier-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }} aria-label="Expand" />
                  <th>Admin Account</th>
                  <th className="text-center">Assigned Users</th>
                  <th className="text-end">Received Credits</th>
                  <th className="text-end">Distributed Credits</th>
                  <th className="text-end">Remaining Credits</th>
                  <th className="text-end">Users Wallet Total</th>
                  <th className="text-center">Status</th>
                  <th className="text-end">Inspect</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-4 text-secondary">
                      Loading Admin hierarchy...
                    </td>
                  </tr>
                ) : adminHierarchy.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-4 text-secondary">
                      No Admin accounts found.
                    </td>
                  </tr>
                ) : (
                  adminHierarchy.map((item) => {
                    const adm = item.admin;
                    const isOpen = Boolean(expandedAdmins[adm.id]);
                    const activeSubTab = adminSubTab[adm.id] || 'users';
                    const superAdminRows = item.superAdminTransactions || [];
                    const adminToUserRows = item.adminToUserTransactions || [];
                    const userActivityRows = item.userActivityTransactions || [];

                    return (
                      <React.Fragment key={adm.id}>
                        <tr
                          className={`sz-adm-hier-row ${isOpen ? 'is-expanded' : ''}`}
                          onClick={() => toggleAdminExpand(adm.id)}
                        >
                          <td className="text-center">
                            <span className="sz-adm-hier-chevron" aria-hidden="true">
                              {isOpen ? <FiChevronDown size={16} /> : <FiChevronRight size={16} />}
                            </span>
                          </td>
                          <td>
                            <div className="fw-bold sz-adm-cell-strong">{adm.username}</div>
                            <div className="sz-adm-meta">
                              {adm.fullName} · <span className="font-monospace">{adm.id}</span>
                            </div>
                          </td>
                          <td className="text-center sz-adm-num fw-bold">{item.userCount}</td>
                          <td className="text-end sz-adm-num fw-bold">{formatNum(item.receivedCredits)}</td>
                          <td className="text-end sz-adm-num sz-adm-val-pos fw-bold">
                            {formatNum(item.distributedCredits)}
                          </td>
                          <td className="text-end sz-adm-num fw-bold">{formatNum(item.remainingCredits)}</td>
                          <td className="text-end sz-adm-num fw-semibold">{formatNum(item.totalUserWallet)}</td>
                          <td className="text-center">
                            <span className={`sz-adm-status is-${adm.status}`}>
                              {adm.status === 'active' ? 'Active' : 'Blocked'}
                            </span>
                          </td>
                          <td className="text-end" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className="sz-adm-text-btn"
                              onClick={() => toggleAdminExpand(adm.id)}
                            >
                              {isOpen ? 'Hide' : 'View Users'}
                            </button>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="sz-adm-hier-detail-row">
                            <td colSpan={9} className="p-0">
                              <div className="sz-adm-hier-expand">
                                <div className="sz-adm-hier-expand-bar">
                                  <div className="sz-adm-hier-tabs" role="tablist">
                                    <button
                                      type="button"
                                      role="tab"
                                      aria-selected={activeSubTab === 'users'}
                                      className={`sz-adm-hier-tab ${activeSubTab === 'users' ? 'is-active' : ''}`}
                                      onClick={() =>
                                        setAdminSubTab((prev) => ({ ...prev, [adm.id]: 'users' }))
                                      }
                                    >
                                      Assigned Users ({item.userCount})
                                    </button>
                                    <button
                                      type="button"
                                      role="tab"
                                      aria-selected={activeSubTab === 'from_superadmin'}
                                      className={`sz-adm-hier-tab ${activeSubTab === 'from_superadmin' ? 'is-active' : ''}`}
                                      onClick={() =>
                                        setAdminSubTab((prev) => ({ ...prev, [adm.id]: 'from_superadmin' }))
                                      }
                                    >
                                      From Super Admin ({superAdminRows.length})
                                    </button>
                                    <button
                                      type="button"
                                      role="tab"
                                      aria-selected={activeSubTab === 'admin_to_user'}
                                      className={`sz-adm-hier-tab ${activeSubTab === 'admin_to_user' ? 'is-active' : ''}`}
                                      onClick={() =>
                                        setAdminSubTab((prev) => ({ ...prev, [adm.id]: 'admin_to_user' }))
                                      }
                                    >
                                      Admin → User ({adminToUserRows.length})
                                    </button>
                                    <button
                                      type="button"
                                      role="tab"
                                      aria-selected={activeSubTab === 'user_activity'}
                                      className={`sz-adm-hier-tab ${activeSubTab === 'user_activity' ? 'is-active' : ''}`}
                                      onClick={() =>
                                        setAdminSubTab((prev) => ({ ...prev, [adm.id]: 'user_activity' }))
                                      }
                                    >
                                      User Report ({userActivityRows.length})
                                    </button>
                                    <button
                                      type="button"
                                      role="tab"
                                      aria-selected={activeSubTab === 'report'}
                                      className={`sz-adm-hier-tab ${activeSubTab === 'report' ? 'is-active' : ''}`}
                                      onClick={() =>
                                        setAdminSubTab((prev) => ({ ...prev, [adm.id]: 'report' }))
                                      }
                                    >
                                      Summary
                                    </button>
                                  </div>

                                  <div className="d-flex align-items-center gap-2 flex-wrap">
                                    <Link
                                      to={`/admin/create-user?role=user&parentAdminId=${encodeURIComponent(adm.id)}`}
                                      className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm text-decoration-none"
                                    >
                                      <FiUserPlus size={13} />
                                      <span>Add User to {adm.username}</span>
                                    </Link>
                                    <button
                                      type="button"
                                      className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm"
                                      onClick={() => exportSingleAdminReport(item)}
                                    >
                                      <FiDownload size={13} />
                                      <span>Export Report</span>
                                    </button>
                                  </div>
                                </div>

                                {activeSubTab === 'users' && (
                                  <div className="table-responsive">
                                    <table className="sz-adm-table sz-adm-subtable">
                                      <thead>
                                        <tr>
                                          <th>User ID</th>
                                          <th>Username</th>
                                          <th>Full Name</th>
                                          <th className="text-end">Assigned Credits</th>
                                          <th className="text-end">Current Wallet</th>
                                          <th className="text-center">Bets (W / L / V)</th>
                                          <th className="text-end">Net Bet P/L</th>
                                          <th className="text-center">Status</th>
                                          <th className="text-end">Reports</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {item.users.length === 0 ? (
                                          <tr>
                                            <td colSpan={9} className="text-center py-3 text-secondary">
                                              No users assigned to {adm.username} yet.
                                            </td>
                                          </tr>
                                        ) : (
                                          item.users.map((u) => (
                                            <tr key={u.id}>
                                              <td className="font-monospace small text-nowrap">{u.id}</td>
                                              <td className="fw-bold sz-adm-cell-strong">{u.username}</td>
                                              <td>{u.fullName}</td>
                                              <td className="text-end sz-adm-num">{formatNum(u.creditsReceived)}</td>
                                              <td className="text-end sz-adm-num fw-bold">
                                                {formatNum(u.virtualBalance)}
                                              </td>
                                              <td className="text-center sz-adm-num small">
                                                {u.totalBets}{' '}
                                                <span className="text-secondary">
                                                  ({u.wonBets}/{u.lostBets}/{u.voidBets})
                                                </span>
                                              </td>
                                              <td
                                                className={`text-end sz-adm-num fw-bold ${
                                                  u.netBetPL > 0
                                                    ? 'sz-adm-val-pos'
                                                    : u.netBetPL < 0
                                                    ? 'sz-adm-val-neg'
                                                    : ''
                                                }`}
                                              >
                                                {u.netBetPL > 0 ? `+${formatNum(u.netBetPL)}` : formatNum(u.netBetPL)}
                                              </td>
                                              <td className="text-center">
                                                <span className={`sz-adm-status is-${u.status}`}>
                                                  {u.status === 'active' ? 'Active' : 'Blocked'}
                                                </span>
                                              </td>
                                              <td className="text-end text-nowrap">
                                                <Link
                                                  to={`/admin/account-statement?userId=${encodeURIComponent(u.id)}`}
                                                  className="sz-adm-text-btn me-2 text-decoration-none"
                                                >
                                                  Statement
                                                </Link>
                                                <Link
                                                  to={`/admin/reports/user-activity?userId=${encodeURIComponent(u.id)}`}
                                                  className="sz-adm-text-btn text-decoration-none"
                                                >
                                                  User Report
                                                </Link>
                                              </td>
                                            </tr>
                                          ))
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                )}

                                {activeSubTab === 'from_superadmin' &&
                                  renderSeparatedTxTable(
                                    superAdminRows,
                                    `No Super Admin credit allocations found for ${adm.username}.`,
                                    'superadmin'
                                  )}

                                {activeSubTab === 'admin_to_user' &&
                                  renderSeparatedTxTable(
                                    adminToUserRows,
                                    `No Admin-to-User credit transfers found for ${adm.username}.`,
                                    'admin_to_user'
                                  )}

                                {activeSubTab === 'user_activity' &&
                                  renderSeparatedTxTable(
                                    userActivityRows,
                                    `No User bets, match settlements, or user-to-user transfers yet for ${adm.username}'s users.`,
                                    'user_activity'
                                  )}

                                {activeSubTab === 'report' && (
                                  <div className="sz-adm-hier-report-body">
                                    <div className="sz-adm-report-grid">
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Credits From Super Admin</span>
                                        <strong className="sz-adm-report-v">{formatNum(item.receivedCredits)}</strong>
                                      </div>
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Transferred to Users</span>
                                        <strong className="sz-adm-report-v sz-adm-val-pos">
                                          {formatNum(item.distributedCredits)}
                                        </strong>
                                      </div>
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Remaining Admin Credits</span>
                                        <strong className="sz-adm-report-v">{formatNum(item.remainingCredits)}</strong>
                                      </div>
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Assigned Users</span>
                                        <strong className="sz-adm-report-v">
                                          {item.report.userCount}{' '}
                                          <span className="sz-adm-meta fw-normal">
                                            ({item.report.activeUsers} active · {item.report.blockedUsers} blocked)
                                          </span>
                                        </strong>
                                      </div>
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Users Current Wallet Sum</span>
                                        <strong className="sz-adm-report-v">{formatNum(item.totalUserWallet)}</strong>
                                      </div>
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Demo Bets Placed</span>
                                        <strong className="sz-adm-report-v">
                                          {item.report.totalBets}{' '}
                                          <span className="sz-adm-meta fw-normal">
                                            ({item.report.openBets} open · {item.report.settledBets} settled)
                                          </span>
                                        </strong>
                                      </div>
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Settlement Breakdown</span>
                                        <strong className="sz-adm-report-v">
                                          {item.report.wonBets}W / {item.report.lostBets}L / {item.report.voidBets}V
                                        </strong>
                                      </div>
                                      <div className="sz-adm-report-item">
                                        <span className="sz-adm-report-k">Net User Bet P/L</span>
                                        <strong
                                          className={`sz-adm-report-v ${
                                            item.report.netUserPL > 0
                                              ? 'sz-adm-val-pos'
                                              : item.report.netUserPL < 0
                                              ? 'sz-adm-val-neg'
                                              : ''
                                          }`}
                                        >
                                          {item.report.netUserPL > 0
                                            ? `+${formatNum(item.report.netUserPL)}`
                                            : formatNum(item.report.netUserPL)}
                                        </strong>
                                      </div>
                                    </div>

                                    {item.settlements.length > 0 && (
                                      <div className="mt-3">
                                        <div className="sz-adm-subhead">
                                          <FiFileText size={14} />
                                          <span>Match Settlement History ({item.settlements.length})</span>
                                        </div>
                                        <div className="table-responsive">
                                          <table className="sz-adm-table sz-adm-subtable">
                                            <thead>
                                              <tr>
                                                <th>User</th>
                                                <th>Event</th>
                                                <th>Selection</th>
                                                <th className="text-center">Outcome</th>
                                                <th className="text-end">Stake</th>
                                                <th className="text-end">Wallet Credit</th>
                                                <th className="text-end">Closing Bal.</th>
                                                <th>Settled At</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {item.settlements.map((s) => (
                                                <tr key={s.id}>
                                                  <td className="fw-bold sz-adm-cell-strong">{s.username}</td>
                                                  <td>{s.eventName}</td>
                                                  <td>
                                                    {s.selection}{' '}
                                                    <span className="sz-adm-meta">({s.marketName})</span>
                                                  </td>
                                                  <td className="text-center">
                                                    <span
                                                      className={`sz-adm-status is-${
                                                        s.outcome === 'won'
                                                          ? 'active'
                                                          : s.outcome === 'lost'
                                                          ? 'blocked'
                                                          : 'pending'
                                                      }`}
                                                    >
                                                      {s.outcome.toUpperCase()}
                                                    </span>
                                                  </td>
                                                  <td className="text-end sz-adm-num">{formatNum(s.stake)}</td>
                                                  <td className="text-end sz-adm-num sz-adm-val-pos fw-bold">
                                                    {s.walletCredit > 0 ? `+${formatNum(s.walletCredit)}` : '0'}
                                                  </td>
                                                  <td className="text-end sz-adm-num fw-bold">
                                                    {formatNum(s.closingBalance)}
                                                  </td>
                                                  <td className="text-nowrap small text-secondary">
                                                    {formatDateTimeShort(s.settledAt)}
                                                  </td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!isSuperView && myScopeReport && (
        <div className="sz-adm-panel">
          <div className="sz-adm-panel-head">
            <div className="sz-adm-panel-title-group">
              <span className="sz-adm-panel-ico" aria-hidden="true">
                <FiUsers size={18} />
              </span>
              <div>
                <h2 className="sz-adm-panel-title">My Assigned Users ({myScopeReport.userCount})</h2>
                <div className="sz-adm-meta">
                  Remaining distributable credits: {formatNum(myScopeReport.remainingCredits)}
                </div>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="sz-adm-table">
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Username</th>
                  <th>Full Name</th>
                  <th className="text-end">Assigned Credits</th>
                  <th className="text-end">Current Wallet</th>
                  <th className="text-center">Bets (W/L/V)</th>
                  <th className="text-end">Net Bet P/L</th>
                  <th className="text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {myScopeReport.users.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-4 text-secondary">
                      No assigned users yet.
                    </td>
                  </tr>
                ) : (
                  myScopeReport.users.map((u) => (
                    <tr key={u.id}>
                      <td className="font-monospace small text-nowrap">{u.id}</td>
                      <td className="fw-bold sz-adm-cell-strong">{u.username}</td>
                      <td>{u.fullName}</td>
                      <td className="text-end sz-adm-num">{formatNum(u.creditsReceived)}</td>
                      <td className="text-end sz-adm-num fw-bold">{formatNum(u.virtualBalance)}</td>
                      <td className="text-center sz-adm-num small">
                        {u.totalBets}{' '}
                        <span className="text-secondary">
                          ({u.wonBets}/{u.lostBets}/{u.voidBets})
                        </span>
                      </td>
                      <td
                        className={`text-end sz-adm-num fw-bold ${
                          u.netBetPL > 0 ? 'sz-adm-val-pos' : u.netBetPL < 0 ? 'sz-adm-val-neg' : ''
                        }`}
                      >
                        {u.netBetPL > 0 ? `+${formatNum(u.netBetPL)}` : formatNum(u.netBetPL)}
                      </td>
                      <td className="text-center">
                        <span className={`sz-adm-status is-${u.status}`}>
                          {u.status === 'active' ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
