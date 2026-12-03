import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiDownload, FiSearch } from 'react-icons/fi';
import apiClient, { getApiErrorMessage } from '../../services/apiClient';
import { formatDateTimeShort } from '../../utils/formatters';
import { downloadCsv } from '../../utils/csvExport';

function fmt(n) {
  return Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* ============================================================================
   1. ADMIN ACCOUNT STATEMENT (/admin/account-statement)
   ============================================================================ */
export function AdminAccountStatementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);

  const initialUserId = searchParams.get('userId') || 'all';
  const [draftUserId, setDraftUserId] = useState(initialUserId);
  const [draftDateFrom, setDraftDateFrom] = useState('');
  const [draftDateTo, setDraftDateTo] = useState('');
  const [draftSearch, setDraftSearch] = useState('');

  const [applied, setApplied] = useState({
    userId: initialUserId,
    dateFrom: '',
    dateTo: '',
    search: '',
  });

  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/admin/users', { params: { limit: 100 } })
      .then((res) => {
        if (res.data?.ok) setUsers(res.data.items || []);
      })
      .catch(() => {});
  }, []);

  const loadStatement = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/admin/account-statement', {
        params: {
          userId: applied.userId,
          search: applied.search,
          dateFrom: applied.dateFrom,
          dateTo: applied.dateTo,
          page,
          limit: 20,
        },
      });
      if (data?.ok) {
        setItems(data.items || []);
        setSelectedUser(data.selectedUser || null);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load account statement.'));
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    loadStatement();
  }, [loadStatement]);

  function handleApply(e) {
    if (e) e.preventDefault();
    setPage(1);
    setApplied({
      userId: draftUserId,
      dateFrom: draftDateFrom,
      dateTo: draftDateTo,
      search: draftSearch,
    });
    const nextParams = new URLSearchParams(searchParams);
    if (draftUserId === 'all') nextParams.delete('userId');
    else nextParams.set('userId', draftUserId);
    setSearchParams(nextParams, { replace: true });
  }

  function handleClear() {
    setDraftUserId('all');
    setDraftDateFrom('');
    setDraftDateTo('');
    setDraftSearch('');
    setPage(1);
    setApplied({ userId: 'all', dateFrom: '', dateTo: '', search: '' });
    if (searchParams.has('userId')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('userId');
      setSearchParams(nextParams, { replace: true });
    }
  }

  function handleExport() {
    downloadCsv(
      `sportzone-account-statement-${selectedUser?.username || 'all'}`,
      ['Transaction ID', 'Transaction Date', 'Username', 'Transaction Type', 'Opening Balance', 'Credit', 'Debit', 'Closing Balance', 'Remarks'],
      items.map((tx) => [
        tx.id,
        formatDateTimeShort(tx.createdAt),
        tx.username,
        tx.type,
        tx.openingBalance,
        tx.credit,
        tx.debit,
        tx.closingBalance,
        tx.remarks,
      ])
    );
  }

  return (
    <div className="sz-adm-page">
      <div className="sz-adm-page-head">
        <div>
          <h1 className="sz-adm-page-title">Account Statement</h1>
          <p className="sz-adm-page-sub">
            Opening, credit, debit, and closing virtual balances ({total} records)
          </p>
        </div>
        <button
          type="button"
          className="sz-adm-btn sz-adm-btn-primary sz-adm-btn-sm"
          disabled={items.length === 0}
          onClick={handleExport}
        >
          <FiDownload size={14} />
          <span>Export CSV</span>
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>}

      <form className="sz-adm-filter-bar" onSubmit={handleApply}>
        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor="stmt-account">Account:</label>
          <select
            id="stmt-account"
            className="sz-adm-filter-select"
            value={draftUserId}
            onChange={(e) => setDraftUserId(e.target.value)}
          >
            <option value="all">All</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username} ({u.role === 'admin' ? 'Admin' : 'User'})
              </option>
            ))}
          </select>
        </div>

        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor="stmt-from">From:</label>
          <input
            id="stmt-from"
            type="date"
            className="sz-adm-filter-date"
            value={draftDateFrom}
            onChange={(e) => setDraftDateFrom(e.target.value)}
          />
        </div>

        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor="stmt-to">To:</label>
          <input
            id="stmt-to"
            type="date"
            className="sz-adm-filter-date"
            value={draftDateTo}
            onChange={(e) => setDraftDateTo(e.target.value)}
          />
        </div>

        <button type="submit" className="sz-adm-filter-apply">Apply</button>
        <button type="button" className="sz-adm-filter-clear" onClick={handleClear}>Clear</button>

        <div className="sz-adm-filter-search">
          <FiSearch size={15} />
          <input
            type="text"
            placeholder="Search records..."
            value={draftSearch}
            onChange={(e) => {
              const val = e.target.value;
              setDraftSearch(val);
              setPage(1);
              setApplied((prev) => ({ ...prev, search: val }));
            }}
          />
        </div>
      </form>

      {selectedUser && (
        <div className="sz-adm-panel mb-3 p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <strong className="text-dark">{selectedUser.fullName}</strong>{' '}
            <span className="sz-adm-meta">
              · {selectedUser.username} · {selectedUser.id}
            </span>
          </div>
          <div className="small text-secondary">
            Current Virtual Balance:{' '}
            <strong className="text-dark sz-adm-num">{fmt(selectedUser.virtualBalance)}</strong>
          </div>
        </div>
      )}

      <div className="sz-adm-panel">
        <div className="table-responsive">
          <table className="sz-adm-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Transaction Date</th>
                <th>Username</th>
                <th>Transaction Type</th>
                <th className="text-end">Opening Balance</th>
                <th className="text-end">Credit</th>
                <th className="text-end">Debit</th>
                <th className="text-end">Closing Balance</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-secondary">Loading statement...</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-secondary">No statement records match your filters.</td>
                </tr>
              ) : (
                items.map((tx) => (
                  <tr key={tx.id}>
                    <td className="font-monospace small text-nowrap">{tx.id}</td>
                    <td className="text-nowrap small text-secondary">{formatDateTimeShort(tx.createdAt)}</td>
                    <td className="fw-semibold text-dark">{tx.username}</td>
                    <td className="small text-secondary">{tx.type.replace(/_/g, ' ')}</td>
                    <td className="text-end sz-adm-num">{fmt(tx.openingBalance)}</td>
                    <td className="text-end sz-adm-num text-success fw-semibold">
                      {tx.credit > 0 ? `+${fmt(tx.credit)}` : '0.00'}
                    </td>
                    <td className="text-end sz-adm-num text-danger fw-semibold">
                      {tx.debit > 0 ? `-${fmt(tx.debit)}` : '0.00'}
                    </td>
                    <td className="text-end sz-adm-num fw-bold text-dark">{fmt(tx.closingBalance)}</td>
                    <td className="small">{tx.remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="sz-adm-pagination">
          <span className="small text-secondary">Page {page} of {totalPages}</span>
          <div className="d-flex gap-2">
            <button type="button" className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <button type="button" className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. ADMIN TRANSFER HISTORY (/admin/transfer-history)
   ============================================================================ */
export function AdminTransferHistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [draftType, setDraftType] = useState('all');
  const [draftDateFrom, setDraftDateFrom] = useState('');
  const [draftDateTo, setDraftDateTo] = useState('');
  const [draftSearch, setDraftSearch] = useState('');

  const [applied, setApplied] = useState({
    initiatedBy: 'all',
    dateFrom: '',
    dateTo: '',
    search: '',
  });

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadTransfers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/admin/transfers', {
        params: {
          search: applied.search,
          initiatedBy: applied.initiatedBy,
          dateFrom: applied.dateFrom,
          dateTo: applied.dateTo,
          page,
          limit: 15,
        },
      });
      if (data?.ok) {
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load transfer history.'));
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  function handleApply(e) {
    if (e) e.preventDefault();
    setPage(1);
    setApplied({
      initiatedBy: draftType,
      dateFrom: draftDateFrom,
      dateTo: draftDateTo,
      search: draftSearch,
    });
  }

  function handleClear() {
    setDraftType('all');
    setDraftDateFrom('');
    setDraftDateTo('');
    setDraftSearch('');
    setPage(1);
    setApplied({ initiatedBy: 'all', dateFrom: '', dateTo: '', search: '' });
  }

  function handleExport() {
    downloadCsv(
      'sportzone-admin-transfer-history',
      ['Transaction ID', 'Sender', 'Receiver', 'Initiated By', 'Virtual Amount', 'Sender Prev Bal', 'Sender Updated Bal', 'Receiver Updated Bal', 'Date & Time', 'Status', 'Remarks'],
      items.map((t) => [
        t.id,
        t.senderUsername,
        t.receiverUsername,
        `${t.initiatedBy} (${t.initiatedByUsername})`,
        t.amount,
        t.senderOpeningBalance,
        t.senderClosingBalance,
        t.receiverClosingBalance,
        formatDateTimeShort(t.createdAt),
        t.status,
        t.remarks,
      ])
    );
  }

  return (
    <div className="sz-adm-page">
      <div className="sz-adm-page-head">
        <div>
          <h1 className="sz-adm-page-title">Transfer History</h1>
          <p className="sz-adm-page-sub">
            Auditable record of virtual credit transfers ({total} records)
          </p>
        </div>
        <button
          type="button"
          className="sz-adm-btn sz-adm-btn-primary sz-adm-btn-sm"
          disabled={items.length === 0}
          onClick={handleExport}
        >
          <FiDownload size={14} />
          <span>Export CSV</span>
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>}

      <form className="sz-adm-filter-bar" onSubmit={handleApply}>
        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor="tr-type">Type:</label>
          <select
            id="tr-type"
            className="sz-adm-filter-select"
            value={draftType}
            onChange={(e) => setDraftType(e.target.value)}
          >
            <option value="all">All</option>
            <option value="user">User Transfers</option>
            <option value="admin">Admin Transfers</option>
          </select>
        </div>

        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor="tr-from">From:</label>
          <input
            id="tr-from"
            type="date"
            className="sz-adm-filter-date"
            value={draftDateFrom}
            onChange={(e) => setDraftDateFrom(e.target.value)}
          />
        </div>

        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor="tr-to">To:</label>
          <input
            id="tr-to"
            type="date"
            className="sz-adm-filter-date"
            value={draftDateTo}
            onChange={(e) => setDraftDateTo(e.target.value)}
          />
        </div>

        <button type="submit" className="sz-adm-filter-apply">Apply</button>
        <button type="button" className="sz-adm-filter-clear" onClick={handleClear}>Clear</button>

        <div className="sz-adm-filter-search">
          <FiSearch size={15} />
          <input
            type="text"
            placeholder="Search records..."
            value={draftSearch}
            onChange={(e) => {
              const val = e.target.value;
              setDraftSearch(val);
              setPage(1);
              setApplied((prev) => ({ ...prev, search: val }));
            }}
          />
        </div>
      </form>

      <div className="sz-adm-panel">
        <div className="table-responsive">
          <table className="sz-adm-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Sender</th>
                <th>Receiver</th>
                <th>Type</th>
                <th className="text-end">Virtual Amount</th>
                <th className="text-end">Previous Balance</th>
                <th className="text-end">Updated Balance</th>
                <th>Date &amp; Time</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} className="text-center py-4 text-secondary">Loading transfers...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={10} className="text-center py-4 text-secondary">No transfer records found.</td></tr>
              ) : (
                items.map((t) => (
                  <tr key={t.id}>
                    <td className="font-monospace small text-nowrap">{t.id}</td>
                    <td className="fw-semibold text-dark">{t.senderUsername}</td>
                    <td className="fw-semibold text-dark">{t.receiverUsername}</td>
                    <td className="small text-secondary text-capitalize">{t.initiatedBy} transfer</td>
                    <td className="text-end sz-adm-num fw-bold text-dark">{fmt(t.amount)}</td>
                    <td className="text-end sz-adm-num text-secondary">{fmt(t.senderOpeningBalance)}</td>
                    <td className="text-end sz-adm-num">{fmt(t.senderClosingBalance)}</td>
                    <td className="text-nowrap small text-secondary">{formatDateTimeShort(t.createdAt)}</td>
                    <td><span className="sz-adm-status is-active text-capitalize">{t.status}</span></td>
                    <td className="small">{t.remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="sz-adm-pagination">
          <span className="small text-secondary">Page {page} of {totalPages}</span>
          <div className="d-flex gap-2">
            <button type="button" className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <button type="button" className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. SEPARATED REPORTS ENGINE
      - Super Admin -> Admin Credit Report (superadmin_to_admin)
      - Admin -> User Credit Transfer Report (admin_to_user)
      - User Activity & Wallet Report (user_activity)
   ============================================================================ */
function AdminSeparatedReportPage({
  category,
  title,
  subtitle,
  csvName,
  typeLabel,
  typeOptions,
  emptyLabel,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlUserId = searchParams.get('userId') || 'all';

  const [items, setItems] = useState([]);
  const [draftType, setDraftType] = useState('all');
  const [draftDateFrom, setDraftDateFrom] = useState('');
  const [draftDateTo, setDraftDateTo] = useState('');
  const [draftSearch, setDraftSearch] = useState('');

  const [applied, setApplied] = useState({
    userId: urlUserId,
    type: 'all',
    dateFrom: '',
    dateTo: '',
    search: '',
  });

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Keep in sync when switching between the 3 report routes
  useEffect(() => {
    setDraftType('all');
    setDraftDateFrom('');
    setDraftDateTo('');
    setDraftSearch('');
    setPage(1);
    setApplied({
      userId: urlUserId,
      type: 'all',
      dateFrom: '',
      dateTo: '',
      search: '',
    });
  }, [category, urlUserId]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/admin/transactions', {
        params: {
          category,
          userId: applied.userId,
          type: applied.type,
          search: applied.search,
          dateFrom: applied.dateFrom,
          dateTo: applied.dateTo,
          page,
          limit: 20,
        },
      });
      if (data?.ok) {
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load report.'));
    } finally {
      setLoading(false);
    }
  }, [category, applied, page]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  function handleApply(e) {
    if (e) e.preventDefault();
    setPage(1);
    setApplied((prev) => ({
      ...prev,
      type: draftType,
      dateFrom: draftDateFrom,
      dateTo: draftDateTo,
      search: draftSearch,
    }));
  }

  function handleClear() {
    setDraftType('all');
    setDraftDateFrom('');
    setDraftDateTo('');
    setDraftSearch('');
    setPage(1);
    setApplied({
      userId: 'all',
      type: 'all',
      dateFrom: '',
      dateTo: '',
      search: '',
    });
    if (searchParams.has('userId')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('userId');
      setSearchParams(nextParams, { replace: true });
    }
  }

  function handleExport() {
    downloadCsv(
      csvName,
      ['Report ID', 'From', 'To / Account', 'Type', 'Credit', 'Debit', 'Opening Balance', 'Closing Balance', 'Date & Time', 'Remarks'],
      items.map((tx) => [
        tx.id,
        tx.senderUsername || tx.actorUsername || '—',
        tx.username,
        tx.type,
        tx.credit,
        tx.debit,
        tx.openingBalance,
        tx.closingBalance,
        formatDateTimeShort(tx.createdAt),
        tx.remarks,
      ])
    );
  }

  return (
    <div className="sz-adm-page">
      <div className="sz-adm-page-head">
        <div>
          <h1 className="sz-adm-page-title">{title}</h1>
          <p className="sz-adm-page-sub">
            {subtitle} ({total} records)
          </p>
        </div>
        <button
          type="button"
          className="sz-adm-btn sz-adm-btn-primary sz-adm-btn-sm"
          disabled={items.length === 0}
          onClick={handleExport}
        >
          <FiDownload size={14} />
          <span>Export CSV</span>
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>}

      {/* Clean Single-Row Filter Bar */}
      <form className="sz-adm-filter-bar" onSubmit={handleApply}>
        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor={`rep-type-${category}`}>
            {typeLabel}:
          </label>
          <select
            id={`rep-type-${category}`}
            className="sz-adm-filter-select"
            value={draftType}
            onChange={(e) => setDraftType(e.target.value)}
          >
            {typeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor={`rep-from-${category}`}>
            From:
          </label>
          <input
            id={`rep-from-${category}`}
            type="date"
            className="sz-adm-filter-date"
            value={draftDateFrom}
            onChange={(e) => setDraftDateFrom(e.target.value)}
          />
        </div>

        <div className="sz-adm-filter-field">
          <label className="sz-adm-filter-label" htmlFor={`rep-to-${category}`}>
            To:
          </label>
          <input
            id={`rep-to-${category}`}
            type="date"
            className="sz-adm-filter-date"
            value={draftDateTo}
            onChange={(e) => setDraftDateTo(e.target.value)}
          />
        </div>

        <button type="submit" className="sz-adm-filter-apply">
          Apply
        </button>
        <button type="button" className="sz-adm-filter-clear" onClick={handleClear}>
          Clear
        </button>

        <div className="sz-adm-filter-search">
          <FiSearch size={15} />
          <input
            type="text"
            placeholder="Search records..."
            value={draftSearch}
            onChange={(e) => {
              const val = e.target.value;
              setDraftSearch(val);
              setPage(1);
              setApplied((prev) => ({ ...prev, search: val }));
            }}
          />
        </div>
      </form>

      {/* Report Table */}
      <div className="sz-adm-panel">
        <div className="table-responsive">
          <table className="sz-adm-table">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>{category === 'superadmin_to_admin' ? 'From Super Admin' : category === 'admin_to_user' ? 'Admin' : 'Source'}</th>
                <th>{category === 'superadmin_to_admin' ? 'To Admin' : 'User Account'}</th>
                <th>Type</th>
                <th className="text-end">Credit</th>
                <th className="text-end">Debit</th>
                <th className="text-end">Closing Balance</th>
                <th>Date &amp; Time</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-secondary">
                    Loading report...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-secondary">
                    {emptyLabel}
                  </td>
                </tr>
              ) : (
                items.map((tx) => (
                  <tr key={tx.id}>
                    <td className="sz-adm-tx-id">{tx.id}</td>
                    <td className="small fw-semibold text-dark">
                      {category === 'admin_to_user'
                        ? tx.credit > 0
                          ? tx.senderUsername || tx.actorUsername
                          : tx.receiverUsername || tx.actorUsername
                        : tx.senderUsername || tx.actorUsername || '—'}
                    </td>
                    <td className="fw-bold sz-adm-cell-strong">{tx.username}</td>
                    <td className="sz-adm-tx-type">{tx.type.replace(/_/g, ' ')}</td>
                    <td className="text-end sz-adm-num sz-adm-val-pos fw-bold">
                      {tx.credit > 0 ? `+${fmt(tx.credit)}` : '—'}
                    </td>
                    <td className="text-end sz-adm-num sz-adm-val-neg fw-bold">
                      {tx.debit > 0 ? `-${fmt(tx.debit)}` : '—'}
                    </td>
                    <td className="text-end sz-adm-num fw-bold">{fmt(tx.closingBalance)}</td>
                    <td className="text-nowrap small text-secondary">{formatDateTimeShort(tx.createdAt)}</td>
                    <td className="sz-adm-tx-remarks">{tx.remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="sz-adm-pagination">
          <span className="small text-secondary">
            Page {page} of {totalPages}
          </span>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="sz-adm-btn sz-adm-btn-outline sz-adm-btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SuperAdminCreditsReportPage() {
  return (
    <AdminSeparatedReportPage
      category="superadmin_to_admin"
      title="Super Admin Credit Report"
      subtitle="Virtual demo credits allocated or deducted between Super Admin and Admin accounts"
      csvName="sportzone-superadmin-credit-report"
      typeLabel="Type"
      typeOptions={[
        { value: 'all', label: 'All' },
        { value: 'superadmin_allocation', label: 'Credit Allocated' },
        { value: 'superadmin_deduction', label: 'Credit Deducted' },
      ]}
      emptyLabel="No Super Admin credit allocation records found."
    />
  );
}

export function AdminToUserReportPage() {
  return (
    <AdminSeparatedReportPage
      category="admin_to_user"
      title="Admin to User Credit Report"
      subtitle="Virtual demo credits transferred between Admins and their assigned Users"
      csvName="sportzone-admin-to-user-report"
      typeLabel="Type"
      typeOptions={[
        { value: 'all', label: 'All' },
        { value: 'admin_credit', label: 'Admin → User Credit' },
        { value: 'admin_debit', label: 'User → Admin Reclaim' },
      ]}
      emptyLabel="No Admin-to-User credit transfer records found."
    />
  );
}

export function UserActivityReportPage() {
  return (
    <AdminSeparatedReportPage
      category="user_activity"
      title="User Activity & Wallet Report"
      subtitle="User demo bet wagers, match settlements, and user-to-user transfers"
      csvName="sportzone-user-activity-report"
      typeLabel="Type"
      typeOptions={[
        { value: 'all', label: 'All' },
        { value: 'bet_stake', label: 'Bet Stakes' },
        { value: 'bet_win', label: 'Settlement Wins' },
        { value: 'bet_void_refund', label: 'Void Refunds' },
        { value: 'bet_loss', label: 'Settlement Losses' },
        { value: 'transfer_out', label: 'User Transfer Out' },
        { value: 'transfer_in', label: 'User Transfer In' },
      ]}
      emptyLabel="No User bets, match settlements, or user-to-user transfers recorded yet."
    />
  );
}
