import React, { useCallback, useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { toast } from '../components/Toast';
import {
  FiDownload,
  FiKey,
  FiLock,
  FiSend,
} from 'react-icons/fi';
import { useUser } from '../context/UserContext';
// import { useAuth } from '../context/AuthContext';
import { downloadCsv } from '../utils/csvExport';
import apiClient, { getApiErrorMessage } from '../api/apiClient';

function SignInRequiredCard({ title }) {
  return (
    <div className="ex-acc-wrap">
      <div className="ex-md-section-bar">{title}</div>
      <div className="bg-white border border-top-0 p-4 text-center">
        <FiLock size={28} className="text-secondary mb-2" />
        <h3 className="h6 fw-bold text-dark mb-1">Sign In Required</h3>
        <p className="small text-secondary mb-3">
          Please sign in with your registered SportZone account to access {title.toLowerCase()}.
        </p>
        <Link to="/login" className="btn btn-sm btn-primary fw-semibold px-4" style={{ backgroundColor: '#12618c', borderColor: '#12618c' }}>
          Sign In / Register
        </Link>
      </div>
    </div>
  );
}

function useWalletAccount() {
  const { user, userData, loading, isLoggedIn } = useUser();
  const regno = Number(user?.regno ?? user?.regNo ?? user?.Regno);
  return { regno, loading, valid: Boolean(isLoggedIn) && Number.isSafeInteger(regno) && regno > 0 && (userData?.regno == null || Number(userData.regno) === regno) };
}

const money = value => Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The shared Axios client returns the complete Axios response.
function parseBody(value) {
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { throw new Error('API returned non-JSON data. Check the request URL.'); }
  }
  return value;
}
function readResponse(res, label) {
  const data = parseBody(res.data);
  if (import.meta.env.DEV) {
    console.info(label, { status: res.status, url: res.config?.url,
      keys: Object.keys(data || {}), result: data?.result,
      responseKeys: Object.keys(data?.response || {}) });
  }
  return data;
}
function authHeaders() {
  const token = sessionStorage.getItem('token');
  return token && !['null', 'undefined'].includes(token)
    ? { Authorization: `Bearer ${token}` } : {};
}
const isTrue = v => v === true || String(v).trim().toLowerCase() === 'true';
function useReceiver(receiver, regno, enabled) {
  const [state, setState] = useState(null);
  const id = receiver.trim();
  useEffect(() => {
    setState(null);
    if (!enabled || !id) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = readResponse(await apiClient.get('/Auth/UserDetailsById', { params: { loingId: id }, signal: controller.signal, headers: authHeaders() }), 'Receiver API');
        const u = parseBody(data?.user);
        if (!isTrue(data?.result) || !u || String(u.LoginID).toLowerCase() !== id.toLowerCase()) throw new Error(data?.message || 'Receiver verification failed: unexpected result or LoginID. Check Receiver API log.');
        if (Number(u.regNo) === regno) throw new Error('Cannot transfer to your own account.');
        const name = u.Name || [u.fName, u.lName].filter(Boolean).join(' ');
        if (!name) throw new Error('Receiver name unavailable.');
        if (active) setState({ id, regno, name });
      } catch (e) { if (active) setState({ id, regno, error: e.response?.data?.message || e.message || 'Receiver lookup failed.' }); }
    }, 450);
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [id, regno, enabled]);
  return enabled && state?.id === id && state?.regno === regno ? state : null;
}

function useWalletReport(regno, enabled) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(0);
  const reload = useCallback(async () => {
    const id = ++request.current;
    if (!enabled) { setReport(null); setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const data = readResponse(await apiClient.get(`/DepositReport/WalletReport/${regno}`, { params: { type: 'all' }, headers: authHeaders() }), 'Wallet API');
      const body = parseBody(data?.response);
      if ((data?.result != null && !isTrue(data.result)) || !Array.isArray(body?.walletData)) throw new Error(data?.message || 'Wallet report response missing walletData. Check Network response and apiClient interceptor.');
      if (id === request.current) setReport({ ...body, regno });
    } catch (err) {
      if (id === request.current) { setReport(null); setError(err.response?.data?.message || err.message || 'Unable to load report'); }
    } finally { if (id === request.current) setLoading(false); }
  }, [regno, enabled]);
  useEffect(() => { reload(); return () => { request.current++; }; }, [reload]);
  return { report: enabled && report?.regno === regno ? report : null, loading, error, reload };
}

export function UserFundTransferPage() {
  const { refreshUserData } = useUser();
  const { regno, loading: accountLoading, valid } = useWalletAccount();
  const { report, loading, error: reportError, reload } = useWalletReport(regno, valid);
  const [receiver, setReceiver] = useState('');
  const [amount, setAmount] = useState('');
  const receiverInfo = useReceiver(receiver, regno, valid);
  const [submitting, setSubmitting] = useState(false);
  const lock = useRef(false);
  const balance = report?.matchingIncome == null ? NaN : Number(report.matchingIncome);
  const ready = valid && !accountLoading && !loading && Number.isFinite(balance) && balance >= 0;
  async function transfer(e) {
    e.preventDefault();
    if (lock.current || submitting) return;
    const reciveId = receiver.trim();
    const n = Number(amount);
    if (!reciveId) return toast.error('Please enter receiver ID.');
    if (!receiverInfo?.name) return toast.error(receiverInfo?.error || 'Please wait for receiver verification.');
    if (!amount.trim() || !/^\d+(\.\d{1,2})?$/.test(amount) || !Number.isFinite(n) || n <= 0) return toast.error('Please enter a valid transfer amount.');
    if (!ready) return toast.error('Wallet balance unavailable. Please wait or reopen the report.');
    if (n > balance) return toast.error('Insufficient wallet balance.');
    lock.current = true; setSubmitting(true);
    try {
      const data = readResponse(await apiClient.post('/IncomePayout/deposit-to-deposit', { regno, reciveId, amount: n }, { headers: authHeaders() }), 'Transfer API');
      if (isTrue(data?.success)) {
        toast.success(data.message || 'Deposit Balance Transfer Successfully.');
        setReceiver(''); setAmount('');
        try { await refreshUserData(); } catch { console.warn('Transfer succeeded; dashboard refresh failed.'); }
      } else toast.error(data?.message || 'Transfer not confirmed. Check your report before retrying.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transfer outcome unknown. Check your report before retrying.');
    } finally {
      try { await reload(); } finally { lock.current = false; setSubmitting(false); }
    }
  }
  if (accountLoading && !valid) return <div className="p-3">Loading account...</div>;
  if (!valid) return <SignInRequiredCard title="Fund Transfer" />;
  return <div className="ex-acc-wrap">
    <div className="ex-md-section-bar d-flex justify-content-between"><span>Fund Transfer (D2D)</span><Link className="text-white" to="/transfer-history">View Transfer History</Link></div>
    <div className="bg-white border p-3">
      <form noValidate onSubmit={transfer}><div className="row g-3">
        <div className="col-6"><label className="form-label">Receiver ID</label><input className="form-control" value={receiver} onChange={e => setReceiver(e.target.value)} placeholder="Enter receiver ID" disabled={submitting} /><div className="small mt-1" style={{color: receiverInfo?.error ? "#b42318" : "#198754"}}>{receiverInfo?.error || (receiverInfo?.name ? `Receiver Name: ${receiverInfo.name}` : receiver.trim() ? "Checking receiver..." : "")}</div></div>
        <div className="col-6"><label className="form-label">Transfer Amount</label><input className="form-control" type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Enter transfer amount" disabled={submitting} /></div>
        <div className="col-12"><button type="submit" className="btn btn-primary btn-sm" style={{backgroundColor:'#12618c', borderColor:'#12618c', display:'inline-flex', alignItems:'center', justifyContent:'center', gap:8, padding:'10px 18px', whiteSpace:'nowrap', width:'auto', minWidth:150, cursor:submitting?'not-allowed':'pointer'}} disabled={submitting}>{submitting ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /><span>Processing...</span></> : <><FiSend style={{flexShrink:0}} size={16} /><span>Transfer Fund</span></>}</button></div>
      </div></form>
    </div>
    <WalletReportTable regno={regno} report={report} loading={loading} error={reportError} reload={reload} />
  </div>;
}

export function UserTransferHistoryPage() {
  const { regno, loading: accountLoading, valid } = useWalletAccount();
  const state = useWalletReport(regno, valid && !accountLoading);
  if (accountLoading) return <div className="p-3">Loading account...</div>;
  if (!valid) return <SignInRequiredCard title="Transfer History" />;
  return <WalletReportTable regno={regno} {...state} />;
}

function WalletReportTable({regno, report, loading, error}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const rows = (report?.walletData || []).filter(t => [t.ACID,t.Remark,t.transType,t.dt].join(' ').toLowerCase().includes(search.toLowerCase())).sort((a,b) => String(b.TransDate).localeCompare(String(a.TransDate)));
  const pages = Math.max(1, Math.ceil(rows.length/15));
  const current = Math.min(page,pages);
  const visible = rows.slice((current-1)*15,current*15);
  return <div className="ex-acc-wrap mt-3">
    <div className="ex-md-section-bar d-flex justify-content-between"><span>Wallet Report ({rows.length})</span></div>
    <div className="ex-acc-toolbar d-flex flex-wrap gap-2 align-items-center justify-content-between">
      <input className="form-control form-control-sm" style={{width:220}} placeholder="Search transactions" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} />
      <button type="button" className="btn btn-sm btn-outline-primary" disabled={!rows.length} onClick={()=>downloadCsv(`wallet-report-${regno}`,['ID','Date','Type','Credit','Debit','Remarks'],rows.map(t=>[t.ACID,t.dt,t.transType,t.credit,t.debit,String(t.Remark||'').replace(/^[=+@\-\t\r]/,"'$&")]))}><FiDownload /> Export CSV</button>
    </div>
    {error && <div className="alert alert-danger">{error}</div>}
    <div className="table-responsive"><table className="ex-acc-table"><thead><tr>{['SR No','ID','Date','Type','Credit','Debit','Remarks'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
      {loading ? <tr><td colSpan={7}>Loading report...</td></tr> : !visible.length ? <tr><td colSpan={7}>{error ? 'Report unavailable' : 'No transactions found'}</td></tr> : visible.map((t,i)=><tr key={`${t.ACID}-${i}`}><td>{(current-1)*15+i+1}</td><td>{t.ACID}</td><td>{t.dt}</td><td>{t.transType}</td><td className="text-success">{money(t.credit ?? 0)}</td><td className="text-danger">{money(t.debit ?? 0)}</td><td>{t.Remark || '-'}</td></tr>)}
    </tbody></table></div>
    <div className="d-flex justify-content-between p-2"><span>Page {current} of {pages}</span><div className="d-flex gap-2"><button className="btn btn-sm btn-outline-secondary" disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</button><button className="btn btn-sm btn-outline-secondary" disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</button></div></div>
  </div>;
}

export function UserChangePasswordPage() {
  // const { user, isAuthenticated, updateUserState } = useAuth();
  const [mode, setMode] = useState('login');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isAuthenticated) {
    return <SignInRequiredCard title="Change Password" />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!currentPassword || newPassword.length < (mode === 'transaction' ? 4 : 6)) {
      toast.error('Please enter a valid current and new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await apiClient.post('/auth/change-password', {
        mode,
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (data?.ok) {
        toast.success(data.message || 'Password updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        if (data.user) updateUserState(data.user);
      } else {
        toast.error(data?.message || 'Unable to update password.');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update password.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ex-acc-wrap">
      <div className="ex-md-section-bar">Change Password</div>
      <div className="bg-white border border-top-0 p-3 p-md-4">
        <div className="d-flex gap-2 mb-3">
          <button
            type="button"
            className={`btn btn-sm fw-semibold ${mode === 'login' ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={mode === 'login' ? { backgroundColor: '#12618c', borderColor: '#12618c' } : undefined}
            onClick={() => {
              setMode('login');
                                }}
          >
            Login Password
          </button>
          <button
            type="button"
            className={`btn btn-sm fw-semibold ${mode === 'transaction' ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={mode === 'transaction' ? { backgroundColor: '#12618c', borderColor: '#12618c' } : undefined}
            onClick={() => {
              setMode('transaction');
                                }}
          >
            Transaction Password {user?.hasTransactionPassword ? '(Active)' : '(Not Set)'}
          </button>
        </div>


        <form noValidate onSubmit={handleSubmit} style={{ maxWidth: 460 }} className="d-flex flex-column gap-3">
          <div>
            <label className="form-label small fw-semibold text-dark">
              {mode === 'transaction' && !user?.hasTransactionPassword
                ? 'Current Login Password (to authorize)'
                : mode === 'transaction'
                ? 'Current Transaction or Login Password'
                : 'Current Login Password'}
            </label>
            <input
              type="password"
              className="form-control form-control-sm"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="form-label small fw-semibold text-dark">
              New {mode === 'transaction' ? 'Transaction Password (min 4 chars)' : 'Login Password (min 6 chars)'}
            </label>
            <input
              type="password"
              className="form-control form-control-sm"
              minLength={mode === 'transaction' ? 4 : 6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="form-label small fw-semibold text-dark">Confirm New Password</label>
            <input
              type="password"
              className="form-control form-control-sm"
              minLength={mode === 'transaction' ? 4 : 6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <button
              type="submit"
              className="btn btn-sm btn-primary fw-semibold px-4"
              style={{ backgroundColor: '#12618c', borderColor: '#12618c' }}
              disabled={saving}
            >
              {saving ? <span className="spinner-border spinner-border-sm me-1" aria-hidden="true" /> : <FiKey size={14} className="me-1" />}
              {saving ? 'Updating...' : 'Save Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}