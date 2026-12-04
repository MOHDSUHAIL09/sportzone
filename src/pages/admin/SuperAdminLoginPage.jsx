import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiKey, FiLogIn, FiShield, FiUser } from 'react-icons/fi';
// import { useAuth } from '../../context/AuthContext';

export default function SuperAdminLoginPage() {
  // const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSuperAdminLogin(e) {
    e.preventDefault();
    setNotice('');

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setNotice('Please enter your Super Admin username and password.');
      return;
    }

    setSubmitting(true);
    const res = await login({
      identifier: trimmedUser,
      password,
      expectedRole: 'superadmin',
    });
    setSubmitting(false);

    if (res?.ok) {
      navigate('/admin/dashboard', { replace: true });
      return;
    }

    setNotice(res?.error || 'Invalid Super Admin username or password.');
  }

  return (
    <main className="sz-login-screen">
      <div className="sz-login-wrap">
        <div className="sz-login-logo-box">
          <img
            src="/assets/aistudio/image_9f2c9e43.png"
            alt="SPORTZONE"
            className="sz-login-logo"
          />
        </div>

        <section className="sz-login-card" aria-label="Super Admin Login">
          <h1 className="sz-login-heading">
            <span>Super Admin Login</span>
            <FiShield size={18} strokeWidth={2.3} aria-hidden="true" />
          </h1>

          <form onSubmit={handleSuperAdminLogin} className="sz-login-form" noValidate>
            <div className="sz-login-field">
              <input
                type="text"
                className="sz-login-input"
                placeholder="Super Admin Username"
                aria-label="Super Admin Username"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (notice) setNotice('');
                }}
              />
              <span className="sz-login-input-ico" aria-hidden="true">
                <FiUser size={16} />
              </span>
            </div>

            <div className="sz-login-field">
              <input
                type="password"
                className="sz-login-input"
                placeholder="Super Admin Password"
                aria-label="Super Admin Password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (notice) setNotice('');
                }}
              />
              <span className="sz-login-input-ico" aria-hidden="true">
                <FiKey size={16} />
              </span>
            </div>

            {notice && (
              <div className="sz-login-notice" role="status">
                {notice}
              </div>
            )}

            <button
              type="submit"
              className="sz-login-btn"
              disabled={submitting}
            >
              <span>{submitting ? 'Verifying...' : 'Login as Super Admin'}</span>
              <FiLogIn size={16} aria-hidden="true" />
            </button>

            <Link to="/home" className="sz-login-back-link">
              <FiArrowLeft size={14} />
              <span>Back to Website</span>
            </Link>
          </form>
        </section>
      </div>
    </main>
  );
}
