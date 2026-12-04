import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Home,
  KeyRound,
  Layers,
  LogOut,
  Menu,
  Power,
  Search,
  Settings,
  Shield,
  Sliders,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wallet,
  X,
} from 'lucide-react';
// import { useAuth } from '../../context/AuthContext';
import { formatDateTimeShort } from '../../utils/formatters';

function buildSidebarGroups(isSuperAdmin) {
  return [
    {
      title: 'Dashboard',
      items: [
        { label: 'Dashboard', to: '/admin/dashboard', icon: Home },
        { label: isSuperAdmin ? 'All Accounts' : 'My Users', to: '/admin/users', icon: Users },
        ...(isSuperAdmin
          ? [{ label: 'Create Admin', to: '/admin/create-user?role=admin', icon: UserPlus }]
          : []),
        { label: 'Create User', to: '/admin/create-user?role=user', icon: UserPlus },
        { label: 'Active Users', to: '/admin/active-users', icon: UserCheck },
        { label: 'Blocked Users', to: '/admin/blocked-users', icon: UserX },
      ],
    },
    {
      title: 'Fund Transfer',
      items: [
        { label: 'Fund Transfer', to: '/admin/fund-transfer', icon: ArrowLeftRight },
        { label: 'Transfer History', to: '/admin/transfer-history', icon: Clock },
        { label: 'Withdrawal Settings', to: '/admin/withdrawal-settings', icon: Wallet },
      ],
    },
    {
      title: 'Reports',
      hasDropdowns: true,
      items: [
        {
          key: 'reports',
          label: 'Reports',
          icon: BarChart3,
          children: [
            {
              label: isSuperAdmin ? 'Admin Hierarchy Report' : 'Assigned Users Report',
              to: '/admin/reports/admin-hierarchy',
              icon: Layers,
            },
            {
              label: 'Super Admin Credits',
              to: '/admin/reports/superadmin-credits',
              icon: Shield,
            },
            {
              label: 'Admin to User Report',
              to: '/admin/reports/admin-transfers',
              icon: ArrowLeftRight,
            },
            {
              label: 'User Activity Report',
              to: '/admin/reports/user-activity',
              icon: Activity,
            },
            {
              label: 'Account Statement',
              to: '/admin/account-statement',
              icon: FileText,
            },
            {
              label: 'Current Bet',
              to: '/admin/current-bet',
              icon: TrendingUp,
            },
          ],
        },
        {
          key: 'settings',
          label: 'Manage Settings',
          icon: Settings,
          children: [
            { label: 'Set Button Values', to: '/admin/button-values', icon: Sliders },
            { label: 'Change Password', to: '/admin/change-password', icon: KeyRound },
          ],
        },
      ],
    },
  ];
}

const REPORT_PATHS = new Set([
  '/admin/reports/admin-hierarchy',
  '/admin/reports/superadmin-credits',
  '/admin/reports/admin-transfers',
  '/admin/reports/user-activity',
  '/admin/account-statement',
  '/admin/current-bet',
]);

const SETTINGS_PATHS = new Set(['/admin/button-values', '/admin/change-password']);

const ROUTE_TITLES = {
  '/admin/dashboard': 'Dashboard',
  '/admin/users': 'All Accounts',
  '/admin/create-user': 'Create Account',
  '/admin/active-users': 'Active Users',
  '/admin/blocked-users': 'Blocked Users',
  '/admin/fund-transfer': 'Fund Transfer',
  '/admin/transfer-history': 'Transfer History',
  '/admin/withdrawal-settings': 'Withdrawal Settings',
  '/admin/reports/admin-hierarchy': 'Admin Hierarchy Report',
  '/admin/reports/superadmin-credits': 'Super Admin Credits',
  '/admin/reports/admin-transfers': 'Admin to User Report',
  '/admin/reports/user-activity': 'User Activity Report',
  '/admin/account-statement': 'Account Statement',
  '/admin/current-bet': 'Current Bet',
  '/admin/button-values': 'Set Button Values',
  '/admin/change-password': 'Change Password',
};

export default function AdminLayout() {
  // const { user, isSuperAdmin, notifications, unreadCount, markNotificationsRead, logout } =
  //   useAuth();
  const sidebarGroups = useMemo(() => buildSidebarGroups(isSuperAdmin), [isSuperAdmin]);
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [openMenus, setOpenMenus] = useState(() => ({
    reports: REPORT_PATHS.has(location.pathname),
    settings: SETTINGS_PATHS.has(location.pathname),
  }));
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    setMobileDrawerOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    if (REPORT_PATHS.has(location.pathname)) {
      setOpenMenus((prev) => ({ ...prev, reports: true }));
    }
    if (SETTINGS_PATHS.has(location.pathname)) {
      setOpenMenus((prev) => ({ ...prev, settings: true }));
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentTitle = useMemo(() => {
    if (location.pathname === '/admin/reports/admin-hierarchy' && !isSuperAdmin) {
      return 'Assigned Users Report';
    }
    if (location.pathname === '/admin/users' && !isSuperAdmin) {
      return 'My Users';
    }
    return ROUTE_TITLES[location.pathname] || 'Dashboard';
  }, [location.pathname, isSuperAdmin]);

  const avatarInitial = useMemo(() => {
    const src = user?.username || user?.fullName || (isSuperAdmin ? 'S' : 'A');
    return src.charAt(0).toUpperCase();
  }, [user, isSuperAdmin]);

  async function handleSignOut() {
    const targetLogin = isSuperAdmin ? '/superadmin/login' : '/admin/login';
    await logout();
    navigate(targetLogin, { replace: true });
  }

  function handleMenuToggle(key, isMobile) {
    if (collapsed && !isMobile) {
      setCollapsed(false);
      setOpenMenus((prev) => ({ ...prev, [key]: true }));
      return;
    }
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleHeaderSearchSubmit(e) {
    e.preventDefault();
    const q = headerSearch.trim();
    navigate(q ? `/admin/users?search=${encodeURIComponent(q)}` : '/admin/users');
  }

  function renderSidebarNav(isMobile = false) {
    return (
      <nav className="sz-adm-nav" aria-label="Super Admin navigation">
        {sidebarGroups.map((group) => (
          <div className="sz-adm-nav-group" key={group.title}>
            {(!collapsed || isMobile) && (
              <div className="sz-adm-nav-group-title">{group.title}</div>
            )}

            {group.hasDropdowns
              ? group.items.map((menu) => {
                  const Icon = menu.icon;
                  const isOpen = Boolean(openMenus[menu.key]);
                  const hasActiveChild = menu.children.some((c) => location.pathname === c.to);
                  return (
                    <div key={menu.key} className="sz-adm-nav-dropdown-wrap">
                      <button
                        type="button"
                        title={collapsed && !isMobile ? menu.label : undefined}
                        aria-expanded={isOpen}
                        className={`sz-adm-nav-link sz-adm-nav-dropdown-btn ${
                          hasActiveChild && !isOpen ? 'is-active' : ''
                        } ${isOpen ? 'is-open' : ''}`}
                        onClick={() => handleMenuToggle(menu.key, isMobile)}
                      >
                        <Icon size={17} strokeWidth={1.85} className="sz-adm-nav-ico flex-shrink-0" />
                        {(!collapsed || isMobile) && (
                          <>
                            <span className="sz-adm-nav-label flex-grow-1">{menu.label}</span>
                            <span className="sz-adm-nav-caret" aria-hidden="true">
                              {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </span>
                          </>
                        )}
                      </button>

                      {isOpen && (!collapsed || isMobile) && (
                        <div className="sz-adm-nav-submenu">
                          {menu.children.map((child) => {
                            const ChildIcon = child.icon;
                            return (
                              <NavLink
                                key={child.to}
                                to={child.to}
                                end
                                className={({ isActive }) =>
                                  `sz-adm-nav-link sz-adm-nav-sublink ${isActive ? 'is-active' : ''}`
                                }
                              >
                                <ChildIcon
                                  size={15}
                                  strokeWidth={1.85}
                                  className="sz-adm-nav-ico flex-shrink-0"
                                />
                                <span className="sz-adm-nav-label">{child.label}</span>
                              </NavLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              : group.items.map((item) => {
                  const Icon = item.icon;
                  const isQueryRoute = item.to.includes('?');
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={!isQueryRoute}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) => {
                        const active = isQueryRoute
                          ? `${location.pathname}${location.search}` === item.to
                          : isActive;
                        return `sz-adm-nav-link ${active ? 'is-active' : ''}`;
                      }}
                    >
                      <Icon size={17} strokeWidth={1.85} className="sz-adm-nav-ico flex-shrink-0" />
                      {(!collapsed || isMobile) && (
                        <span className="sz-adm-nav-label">{item.label}</span>
                      )}
                    </NavLink>
                  );
                })}
          </div>
        ))}
      </nav>
    );
  }

  function renderSidebarFooter(isMobile = false) {
    return (
      <div className="sz-adm-sidebar-footer">
        <button
          type="button"
          onClick={handleSignOut}
          title={collapsed && !isMobile ? 'Sign Out' : undefined}
          className="sz-adm-sb-btn sz-adm-sb-btn-signout"
        >
          <Power size={16} strokeWidth={2.1} className="flex-shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    );
  }

  return (
    <div className={`sz-adm-shell ${collapsed ? 'is-collapsed' : ''}`} data-bs-theme="light">
      {/* Fixed Dark Navy Desktop Sidebar */}
      <aside className="sz-adm-sidebar d-none d-lg-flex">
        <div className="sz-adm-sidebar-brand">
          <Link
            to="/admin/dashboard"
            className="sz-adm-brand-link"
            aria-label="SPORTZONE Dashboard"
          >
            <img
              src="/assets/aistudio/image_9f2c9e43.png"
              alt="SPORTZONE"
              className="sz-adm-logo-img"
            />
          </Link>
        </div>

        <div className="sz-adm-sidebar-scroll">{renderSidebarNav(false)}</div>

        {renderSidebarFooter(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileDrawerOpen && (
        <div
          className="sz-adm-drawer-backdrop d-lg-none"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            className="sz-adm-mobile-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Mobile navigation"
          >
            <div className="sz-adm-sidebar-brand">
              <Link to="/admin/dashboard" className="sz-adm-brand-link">
                <img
                  src="/assets/aistudio/image_9f2c9e43.png"
                  alt="SPORTZONE"
                  className="sz-adm-logo-img"
                />
              </Link>
              <button
                type="button"
                className="sz-adm-collapse-btn"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={16} />
              </button>
            </div>
            <div className="sz-adm-sidebar-scroll">{renderSidebarNav(true)}</div>
            {renderSidebarFooter(true)}
          </aside>
        </div>
      )}

      {/* Main Column: Top White Navbar + Content Viewport */}
      <div className="sz-adm-main-col">
        <header className="sz-adm-header">
          <div className="sz-adm-header-left">
            <button
              type="button"
              className="sz-adm-menu-toggle-btn d-none d-lg-inline-flex"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <Menu size={20} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="sz-adm-menu-toggle-btn d-lg-none"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} strokeWidth={2} />
            </button>

            <form
              className="sz-adm-header-search d-none d-sm-flex"
              onSubmit={handleHeaderSearchSubmit}
            >
              <Search size={16} className="sz-adm-header-search-ico" />
              <input
                type="text"
                placeholder="Search here..."
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                aria-label="Search accounts"
              />
            </form>
          </div>

          <div className="sz-adm-header-right">
            {/* Notifications Bell */}
            <div className="position-relative" ref={notifRef}>
              <button
                type="button"
                className="sz-adm-header-icon-btn"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell size={20} strokeWidth={1.9} />
                {unreadCount > 0 && <span className="sz-adm-notif-badge-dot" />}
              </button>

              {notifOpen && (
                <div className="sz-adm-popover sz-adm-notif-popover">
                  <div className="sz-adm-popover-head">
                    <span className="sz-adm-popover-title">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="sz-adm-text-btn"
                        onClick={() => markNotificationsRead()}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="sz-adm-notif-list">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-secondary small">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div
                          key={n.id}
                          className={`sz-adm-notif-item ${!n.read ? 'is-unread' : ''}`}
                          onClick={() => !n.read && markNotificationsRead(n.id)}
                        >
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <strong className="sz-adm-notif-title">{n.title}</strong>
                            <span className="sz-adm-notif-time">
                              {formatDateTimeShort(n.createdAt)}
                            </span>
                          </div>
                          <div className="sz-adm-notif-msg">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="position-relative" ref={profileRef}>
              <button
                type="button"
                className="sz-adm-profile-btn"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
              >
                <span className="sz-adm-avatar is-initial" aria-hidden="true">
                  {avatarInitial}
                </span>
                <span className="d-none d-md-flex flex-column align-items-start lh-1">
                  <span className="sz-adm-profile-name">
                    {user?.username || (isSuperAdmin ? 'superadmin' : 'admin01')}
                  </span>
                  <span className="sz-adm-profile-role">
                    {isSuperAdmin ? 'Super Admin' : 'Admin'}
                  </span>
                </span>
                <ChevronDown size={15} className="sz-adm-profile-caret" />
              </button>

              {profileOpen && (
                <div className="sz-adm-popover sz-adm-profile-popover">
                  <div className="sz-adm-profile-pop-head">
                    <div className="sz-adm-profile-pop-name">
                      {user?.fullName || (isSuperAdmin ? 'Super Admin' : 'Admin')}
                    </div>
                    <div className="sz-adm-profile-pop-email">
                      {user?.email || 'admin@sportzone.demo'} ·{' '}
                      {isSuperAdmin ? 'Super Admin' : 'Admin'}
                    </div>
                  </div>
                  <div className="sz-adm-pop-list">
                    <Link
                      to={isSuperAdmin ? '/admin/login' : '/superadmin/login'}
                      className="sz-adm-pop-item"
                      onClick={() => setProfileOpen(false)}
                    >
                      <Shield size={14} />
                      <span>{isSuperAdmin ? 'Admin Login' : 'Super Admin Login'}</span>
                    </Link>
                    <Link
                      to="/admin/change-password"
                      className="sz-adm-pop-item"
                      onClick={() => setProfileOpen(false)}
                    >
                      <KeyRound size={14} />
                      <span>Change Password</span>
                    </Link>
                  </div>
                  <div className="sz-adm-pop-sep" />
                  <div className="sz-adm-pop-list">
                    <button
                      type="button"
                      className="sz-adm-pop-item is-danger w-100 border-0 bg-transparent text-start"
                      onClick={handleSignOut}
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="sz-adm-content">
          {/* Breadcrumb Trail */}
          <nav aria-label="Breadcrumb" className="sz-adm-breadcrumb sz-adm-content-crumb">
            <Link to="/admin/dashboard" className="sz-adm-crumb-home" aria-label="Dashboard Home">
              <Home size={14} strokeWidth={2} />
            </Link>
            <ChevronRight size={13} className="sz-adm-crumb-sep" aria-hidden="true" />
            <Link to="/admin/dashboard" className="sz-adm-crumb-root">
              {isSuperAdmin ? 'Super Admin' : 'Admin'}
            </Link>
            <ChevronRight size={13} className="sz-adm-crumb-sep" aria-hidden="true" />
            <span className="sz-adm-crumb-current">{currentTitle}</span>
          </nav>

          <Outlet />
        </main>
      </div>
    </div>
  );
}
