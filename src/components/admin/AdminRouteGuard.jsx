import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { FiArrowLeft, FiLock } from 'react-icons/fi';
// import { useAuth } from '../../context/AuthContext';

export default function AdminRouteGuard({ children }) {
  // const { loading, isAuthenticated, isAdmin, user } = useAuth();

  if (loading) {
    return (
      <div className="sz-adm-guard-screen">
        <div className="sz-adm-guard-card">
          <div className="spinner-border spinner-border-sm text-primary mb-3" role="status" />
          <div className="fw-semibold text-dark">Verifying administrator session...</div>
        </div>
      </div>
    );
  }

  // Strictly require real Admin or Super Admin authentication (no auto-login bypass)
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="sz-adm-guard-screen">
        <div className="sz-adm-guard-card">
          <div className="sz-adm-guard-icon">
            <FiLock size={24} />
          </div>
          <h2 className="h5 fw-bold text-dark mb-2">Administrator Access Required</h2>
          <p className="small text-secondary mb-3">
            Signed in as <strong>{user?.username}</strong> (standard user). This administration console
            is restricted to authorized SportZone administrators only.
          </p>
          <div className="d-flex justify-content-center gap-2 flex-wrap">
            <Link to="/home" className="sz-adm-btn sz-adm-btn-primary text-decoration-none">
              <FiArrowLeft size={15} />
              Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
