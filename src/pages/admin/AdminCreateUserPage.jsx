import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiCheckCircle, FiShield, FiUserPlus } from 'react-icons/fi';
import apiClient, { getApiErrorMessage } from '../../services/apiClient';
// import { useAuth } from '../../context/AuthContext';

export default function AdminCreateUserPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // const { user, isSuperAdmin, refreshMe } = useAuth();

  const initialRole = isSuperAdmin && searchParams.get('role') === 'admin' ? 'admin' : 'user';
  const queryParentAdminId = searchParams.get('parentAdminId') || '';

  const [accountRole, setAccountRole] = useState(initialRole);
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    transactionPassword: '',
    initialBalance: initialRole === 'admin' ? '10000' : '2000',
    parentAdminId: queryParentAdminId,
    status: 'active',
    fundTransferEnabled: true,
    withdrawalEnabled: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdUser, setCreatedUser] = useState(null);

  // Sync role when query param changes (?role=admin vs ?role=user)
  useEffect(() => {
    const requested = searchParams.get('role');
    if (isSuperAdmin && requested === 'admin') {
      setAccountRole('admin');
    } else {
      setAccountRole('user');
    }
    const parentId = searchParams.get('parentAdminId');
    if (parentId) {
      setForm((prev) => ({ ...prev, parentAdminId: parentId }));
    }
  }, [searchParams, isSuperAdmin]);

  const loadAdmins = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoadingAdmins(true);
    try {
      const { data } = await apiClient.get('/admin/users', {
        params: { role: 'admin', limit: 100, sortBy: 'username', sortDir: 'asc' },
      });
      if (data?.ok) {
        const list = data.items || [];
        setAdmins(list);
        setForm((prev) => {
          if (prev.parentAdminId && list.some((a) => a.id === prev.parentAdminId)) {
            return prev;
          }
          return { ...prev, parentAdminId: list[0]?.id || '' };
        });
      }
    } catch {
      // handled on submit if missing
    } finally {
      setLoadingAdmins(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const selectedParentAdmin = useMemo(() => {
    if (!isSuperAdmin) return user;
    return admins.find((a) => a.id === form.parentAdminId) || null;
  }, [isSuperAdmin, admins, form.parentAdminId, user]);

  function handleRoleSwitch(nextRole) {
    if (!isSuperAdmin) return;
    setAccountRole(nextRole);
    setError('');
    setCreatedUser(null);
    setForm((prev) => ({
      ...prev,
      initialBalance: nextRole === 'admin' ? '10000' : '2000',
    }));
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('role', nextRole);
    setSearchParams(nextParams, { replace: true });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setCreatedUser(null);

    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password must match.');
      return;
    }

    const effectiveRole = isSuperAdmin ? accountRole : 'user';
    const amount = Number(form.initialBalance || 0);

    if (effectiveRole === 'user' && selectedParentAdmin && amount > Number(selectedParentAdmin.virtualBalance || 0)) {
      setError(
        `${selectedParentAdmin.username} only has ${Number(
          selectedParentAdmin.virtualBalance || 0
        ).toLocaleString()} remaining virtual credits available.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        role: effectiveRole,
        parentAdminId: effectiveRole === 'user' && isSuperAdmin ? form.parentAdminId : undefined,
        initialBalance: amount,
      };
      const { data } = await apiClient.post('/admin/users', payload);
      if (data?.ok) {
        setCreatedUser(data.user);
        setForm((prev) => ({
          ...prev,
          fullName: '',
          username: '',
          mobile: '',
          email: '',
          password: '',
          confirmPassword: '',
          transactionPassword: '',
          initialBalance: effectiveRole === 'admin' ? '10000' : '2000',
          status: 'active',
          fundTransferEnabled: true,
          withdrawalEnabled: true,
        }));
        await Promise.all([refreshMe({ silent: true }), loadAdmins()]);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to create account.'));
    } finally {
      setSubmitting(false);
    }
  }

  const creatingAdmin = isSuperAdmin && accountRole === 'admin';

  return (
    <div className="sz-adm-page">
      <div className="sz-adm-page-head">
        <div>
          <h1 className="sz-adm-page-title">
            {creatingAdmin ? 'Create Admin Account' : 'Create User Account'}
          </h1>
          <p className="sz-adm-page-sub">
            {creatingAdmin
              ? 'Only Super Admin can provision new Admin accounts and allocate non-redeemable virtual demo credits.'
              : isSuperAdmin
              ? 'Create a demo User account assigned under any Admin; initial virtual demo credits are deducted from the assigned Admin.'
              : `Create a new demo User assigned directly under ${user?.username}. Initial virtual demo credits are deducted from your remaining balance.`}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>}
      {createdUser && (
        <div className="alert alert-success py-2 px-3 small mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <span className="d-inline-flex align-items-center gap-2">
            <FiCheckCircle size={16} />
            Created {createdUser.role === 'admin' ? 'Admin' : 'User'}{' '}
            <strong>{createdUser.username}</strong> ({createdUser.id})
            {createdUser.parentAdminUsername ? ` under ${createdUser.parentAdminUsername}` : ''} with virtual credits{' '}
            <strong>{Number(createdUser.virtualBalance).toLocaleString()}</strong>.
          </span>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-success"
              onClick={() => navigate('/admin/dashboard')}
            >
              View Dashboard
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-success"
              onClick={() => navigate('/admin/users')}
            >
              {isSuperAdmin ? 'View All Accounts' : 'View My Users'}
            </button>
          </div>
        </div>
      )}

      <div className="sz-adm-panel" style={{ maxWidth: 860 }}>
        <div className="sz-adm-panel-head">
          <h2 className="sz-adm-panel-title">Account Details &amp; Virtual Credit Allocation</h2>
          {isSuperAdmin && (
            <div className="sz-adm-segmented" role="group" aria-label="Account Role">
              <button
                type="button"
                className={accountRole === 'user' ? 'is-active' : ''}
                onClick={() => handleRoleSwitch('user')}
              >
                Create User
              </button>
              <button
                type="button"
                className={accountRole === 'admin' ? 'is-active' : ''}
                onClick={() => handleRoleSwitch('admin')}
              >
                Create Admin
              </button>
            </div>
          )}
        </div>
        <div className="sz-adm-panel-body">
          {/* Credit Allocation Context Strip */}
          <div className="sz-adm-summary-list mb-3">
            {creatingAdmin ? (
              <div className="sz-adm-summary-row">
                <span className="sz-adm-summary-k">Credit Source</span>
                <strong className="sz-adm-summary-v">
                  Super Admin Virtual Credit Pool (Non-Redeemable Demo Credits)
                </strong>
              </div>
            ) : (
              <>
                <div className="sz-adm-summary-row">
                  <span className="sz-adm-summary-k">Assigned Parent Admin</span>
                  <strong className="sz-adm-summary-v">
                    {selectedParentAdmin
                      ? `${selectedParentAdmin.username} (${selectedParentAdmin.fullName})`
                      : 'Select an Admin below'}
                  </strong>
                </div>
                <div className="sz-adm-summary-row">
                  <span className="sz-adm-summary-k">Available Credits to Distribute</span>
                  <strong className="sz-adm-summary-v sz-adm-num sz-adm-val-pos">
                    {Number(selectedParentAdmin?.virtualBalance || 0).toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                </div>
              </>
            )}
          </div>

          <form onSubmit={handleSubmit} className="row g-3">
            {isSuperAdmin && !creatingAdmin && (
              <div className="col-12">
                <label className="sz-adm-label">Assign to Admin *</label>
                <select
                  className="form-select form-select-sm sz-adm-input"
                  value={form.parentAdminId}
                  onChange={(e) => setForm((p) => ({ ...p, parentAdminId: e.target.value }))}
                  disabled={loadingAdmins}
                  required
                >
                  <option value="">-- Choose Admin Account --</option>
                  {admins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.username} — {a.fullName} (Remaining Credits: {Number(a.virtualBalance).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="col-md-6">
              <label className="sz-adm-label">Full Name *</label>
              <input
                type="text"
                className="form-control form-control-sm sz-adm-input"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder={creatingAdmin ? 'e.g. Admin 06' : 'e.g. Demo User 0601'}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="sz-adm-label">Username *</label>
              <input
                type="text"
                className="form-control form-control-sm sz-adm-input"
                value={form.username}
                onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                placeholder={creatingAdmin ? 'e.g. admin06' : 'e.g. user0102'}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="sz-adm-label">Mobile Number *</label>
              <input
                type="text"
                className="form-control form-control-sm sz-adm-input"
                value={form.mobile}
                onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
                placeholder="+91 98000 00000"
                required
              />
            </div>
            <div className="col-md-6">
              <label className="sz-adm-label">Email Address *</label>
              <input
                type="email"
                className="form-control form-control-sm sz-adm-input"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder={creatingAdmin ? 'admin06@sportzone.demo' : 'user@sportzone.demo'}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="sz-adm-label">Password (min 6 chars) *</label>
              <input
                type="password"
                className="form-control form-control-sm sz-adm-input"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder={creatingAdmin ? 'e.g. Admin@123' : 'e.g. User@123'}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="sz-adm-label">Confirm Password *</label>
              <input
                type="password"
                className="form-control form-control-sm sz-adm-input"
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="sz-adm-label">Transaction Password (optional)</label>
              <input
                type="password"
                className="form-control form-control-sm sz-adm-input"
                value={form.transactionPassword}
                onChange={(e) => setForm((p) => ({ ...p, transactionPassword: e.target.value }))}
                placeholder="Min 4 chars"
              />
            </div>
            <div className="col-md-4">
              <label className="sz-adm-label">
                {creatingAdmin ? 'Initial Credit Allocation' : 'Initial Virtual Balance'}
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                className="form-control form-control-sm sz-adm-input"
                value={form.initialBalance}
                onChange={(e) => setForm((p) => ({ ...p, initialBalance: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="sz-adm-label">Account Status</label>
              <select
                className="form-select form-select-sm sz-adm-input"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>

            <div className="col-12 d-flex flex-wrap gap-4 pt-1">
              <label className="form-check small">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={form.fundTransferEnabled}
                  onChange={(e) => setForm((p) => ({ ...p, fundTransferEnabled: e.target.checked }))}
                />
                <span className="form-check-label fw-semibold text-dark">Allow Virtual Fund Transfers</span>
              </label>

              <label className="form-check small">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={form.withdrawalEnabled}
                  onChange={(e) => setForm((p) => ({ ...p, withdrawalEnabled: e.target.checked }))}
                />
                <span className="form-check-label fw-semibold text-dark">Allow Simulated Withdrawals</span>
              </label>
            </div>

            <div className="col-12 pt-2 d-flex gap-2">
              <button type="submit" className="sz-adm-btn sz-adm-btn-primary" disabled={submitting}>
                {creatingAdmin ? <FiShield size={15} /> : <FiUserPlus size={15} />}
                <span>
                  {submitting
                    ? 'Creating Account...'
                    : creatingAdmin
                    ? 'Create Admin Account'
                    : 'Create User Account'}
                </span>
              </button>
              <button
                type="button"
                className="sz-adm-btn sz-adm-btn-outline"
                onClick={() => navigate('/admin/users')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
