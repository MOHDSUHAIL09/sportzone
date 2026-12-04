
// import React, {
//   createContext,
//   useContext,
//   useState,
//   useEffect,
//   useCallback,
//   useMemo,
// } from 'react';

// import apiClient, {
//   clearMemoryToken,
//   getApiErrorMessage,
//   setMemoryToken,
// } from '../services/apiClient';

// const AuthContext = createContext(null);

// const DEMO_SESSION_KEY = 'sportzone_demo_session_v1';

// // Restore the cached UI profile only; this is not server authentication.
// function readStoredColorProfile() {
//   try {
//     if (sessionStorage.getItem('isLoggedIn') !== 'true' ||
//         sessionStorage.getItem('isDemoSession') === 'true' ||
//         sessionStorage.getItem(DEMO_SESSION_KEY) === 'active') return null;
//     const regno = sessionStorage.getItem('Regno');
//     if (!regno || !loginId) return null;
//     return {
//       regno, regNo: regno, Regno: regno,
//       loginId,
//       role: 'user', authSource: 'color',
//     };
//   } catch {
//     return null;
//   }
// }

// // Clear Color session storage
// function clearColorSessionStorage() {
//   sessionStorage.removeItem('Regno');
//   sessionStorage.removeItem('loginId');
//   sessionStorage.removeItem('isLoggedIn');
//   sessionStorage.removeItem('isDemoSession');
//   sessionStorage.removeItem(DEMO_SESSION_KEY);
// }

// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(null);
//   const [colorUser, setColorUser] = useState(readStoredColorProfile);

//   const [demoSession, setDemoSession] = useState(false);

//   const [loading, setLoading] = useState(true);
//   const [bootstrapRequired, setBootstrapRequired] = useState(false);
//   const [envPasscodeActive, setEnvPasscodeActive] = useState(false);
//   const [notifications, setNotifications] = useState([]);
//   const [unreadCount, setUnreadCount] = useState(0);
//   const [settings, setSettings] = useState(null);
//   const [blockedNotice, setBlockedNotice] = useState(null);

//   // ==========================================
//   // EXIT DEMO SESSION
//   // ==========================================

//   const exitDemoSession = useCallback(() => {
//     try {
//       sessionStorage.removeItem(DEMO_SESSION_KEY);
//       sessionStorage.removeItem('isDemoSession');
//     } catch {
//       // Ignore storage errors
//     }

//     setDemoSession(false);
//   }, []);

//   // ==========================================
//   // ENTER DEMO SESSION
//   // ==========================================

//   const enterDemoSession = useCallback(() => ({
//     ok: false,
//     error: 'Demo login is disabled.',
//   }), []);

//   // ==========================================
//   // REFRESH EXISTING WEBSITE USER
//   // ==========================================

//   const refreshMe = useCallback(
//     async ({ silent = false } = {}) => {
//       if (!silent) {
//         setLoading(true);
//       }

//       try {
//         const { data } = await apiClient.get('/auth/me');

//         if (data?.ok) {
//           setUser(data.user || null);

//           setNotifications(
//             Array.isArray(data.notifications)
//               ? data.notifications
//               : []
//           );

//           setUnreadCount(Number(data.unreadCount) || 0);

//           setBootstrapRequired(
//             Boolean(data.bootstrapRequired)
//           );

//           setEnvPasscodeActive(
//             Boolean(data.envPasscodeActive)
//           );

//           if (data.settings) {
//             setSettings(data.settings);
//           }

//           if (data.user) {
//             setBlockedNotice(null);
//           }
//         }

//         return data;

//       } catch (err) {
//         if (
//           err?.response?.data?.code === 'ACCOUNT_BLOCKED'
//         ) {
//           clearMemoryToken();
//           setUser(null);

//           setBlockedNotice(
//             err.response.data.error ||
//             'Your account has been restricted by an administrator.'
//           );
//         }

//         return null;

//       } finally {
//         if (!silent) {
//           setLoading(false);
//         }
//       }
//     },
//     []
//   );

//   // ==========================================
//   // INITIAL AUTHENTICATION CHECK
//   // ==========================================

//   useEffect(() => {
//     if (sessionStorage.getItem(DEMO_SESSION_KEY) === 'active' ||
//         sessionStorage.getItem('isDemoSession') === 'true') {
//       clearColorSessionStorage();
//       exitDemoSession();
//     }
//     // Do not run the unrelated website auth check for a cached Color profile.
//     // Protected APIs must independently verify the user's server session.
//     if (readStoredColorProfile()) {
//       setLoading(false);
//       return;
//     }
//     refreshMe();
//   }, [refreshMe, exitDemoSession]);

//   // ==========================================
//   // PERIODIC USER SYNC
//   // ==========================================

//   useEffect(() => {
//     if (!user || demoSession || colorUser) {
//       return undefined;
//     }

//     const timer = setInterval(() => {
//       refreshMe({ silent: true });
//     }, 20000);

//     return () => clearInterval(timer);

//   }, [user, demoSession, colorUser, refreshMe]);

//   // ==========================================
//   // EXISTING WEBSITE LOGIN
//   // ==========================================

//   const login = useCallback(
//     async ({ identifier, password, expectedRole }) => {
//       try {
//         const { data } = await apiClient.post(
//           '/auth/login',
//           {
//             identifier,
//             password,
//             expectedRole,
//           }
//         );

//         if (data?.ok) {
//           exitDemoSession();
//           clearColorSessionStorage();

//           setColorUser(null);

//           setMemoryToken(data.token);
//           setUser(data.user);
//           setBlockedNotice(null);

//           await refreshMe({ silent: true });

//           return {
//             ok: true,
//             user: data.user,
//           };
//         }

//         return {
//           ok: false,
//           error: data?.error || 'Sign in failed.',
//         };

//       } catch (err) {
//         const code = err?.response?.data?.code;

//         const msg = getApiErrorMessage(
//           err,
//           'Unable to sign in.'
//         );

//         if (code === 'ACCOUNT_BLOCKED') {
//           setBlockedNotice(msg);
//         }

//         return {
//           ok: false,
//           error: msg,
//           code,
//         };
//       }
//     },
//     [refreshMe, exitDemoSession]
//   );

//   // ==========================================
//   // COLOR API LOGIN SESSION
//   // ==========================================

//   const loginWithColorSession = useCallback(
//     async (userData) => {
//       try {
//         const regno =
//           userData?.regno ??
//           userData?.regNo ??
//           userData?.Regno ??
//           userData?.RegNo;

//         if (regno == null || regno === '') {
//           return {
//             ok: false,
//             error: 'Registration number not found.',
//           };
//         }

//         // Color user profile
//         const colorSessionUser = {
//           ...userData,

//           regno,
//           regNo: regno,
//           Regno: regno,

//           loginId:
//             userData.loginId ||
//             userData.loginid ||
//             '',

//           name:
//             userData.name ||
//             '',

//           role: 'user',
//           authSource: 'color',
//         };

//         // Exit existing demo session
//         exitDemoSession();

//         // Clear existing website authentication
//         clearMemoryToken();
//         setUser(null);

//         // Save actual Color API registration number
//         sessionStorage.setItem(
//           'Regno',
//           String(regno)
//         );

//         sessionStorage.setItem(
//           'loginId',
//           colorSessionUser.loginId
//         );

//         sessionStorage.setItem(
//           'isLoggedIn',
//           'true'
//         );

//         sessionStorage.removeItem('isDemoSession');

//         // Update React authentication state
//         setColorUser(colorSessionUser);
//         setDemoSession(false);
//         setBlockedNotice(null);
//         setNotifications([]);
//         setUnreadCount(0);
//         setLoading(false);

//         console.log('Color session initialized');

//         return {
//           ok: true,
//           user: colorSessionUser,
//         };

//       } catch (error) {
//         setColorUser(null);
//         clearColorSessionStorage();

//         console.error(
//           'Color session error:',
//           error.message
//         );

//         return {
//           ok: false,
//           error: error.message || 'Color login failed.',
//         };
//       }
//     },
//     [exitDemoSession]
//   );

//   // ==========================================
//   // REGISTER
//   // ==========================================

//   const register = useCallback(
//     async (payload) => {
//       try {
//         const { data } = await apiClient.post(
//           '/auth/register',
//           payload
//         );

//         if (data?.ok) {
//           exitDemoSession();
//           clearColorSessionStorage();

//           setColorUser(null);

//           setMemoryToken(data.token);
//           setUser(data.user);
//           setBlockedNotice(null);

//           await refreshMe({ silent: true });

//           return {
//             ok: true,
//             user: data.user,
//           };
//         }

//         return {
//           ok: false,
//           error: data?.error || 'Registration failed.',
//         };

//       } catch (err) {
//         return {
//           ok: false,
//           error: getApiErrorMessage(
//             err,
//             'Registration failed.'
//           ),
//         };
//       }
//     },
//     [refreshMe, exitDemoSession]
//   );

//   // ==========================================
//   // BOOTSTRAP ADMIN
//   // ==========================================

//   const bootstrapAdmin = useCallback(
//     async (payload) => {
//       try {
//         const { data } = await apiClient.post(
//           '/auth/bootstrap-admin',
//           payload
//         );

//         if (data?.ok) {
//           exitDemoSession();
//           clearColorSessionStorage();

//           setColorUser(null);

//           setMemoryToken(data.token);
//           setUser(data.user);
//           setBootstrapRequired(false);
//           setBlockedNotice(null);

//           await refreshMe({ silent: true });

//           return {
//             ok: true,
//             user: data.user,
//           };
//         }

//         return {
//           ok: false,
//           error: data?.error || 'Admin setup failed.',
//         };

//       } catch (err) {
//         return {
//           ok: false,
//           error: getApiErrorMessage(
//             err,
//             'Admin setup failed.'
//           ),
//         };
//       }
//     },
//     [refreshMe, exitDemoSession]
//   );

//   // ==========================================
//   // ENTER ADMIN SESSION
//   // ==========================================

//   const enterAdminSession = useCallback(async () => {
//     try {
//       const { data } = await apiClient.post(
//         '/auth/demo-admin-session'
//       );

//       if (data?.ok && data?.user) {
//         exitDemoSession();
//         clearColorSessionStorage();

//         setColorUser(null);

//         setMemoryToken(data.token);
//         setUser(data.user);
//         setBootstrapRequired(false);
//         setBlockedNotice(null);

//         refreshMe({ silent: true });

//         return {
//           ok: true,
//           user: data.user,
//         };
//       }

//       return {
//         ok: false,
//         error:
//           data?.error ||
//           'Unable to open Admin Dashboard.',
//       };

//     } catch (err) {
//       return {
//         ok: false,
//         error: getApiErrorMessage(
//           err,
//           'Unable to open Admin Dashboard.'
//         ),
//       };
//     }
//   }, [refreshMe, exitDemoSession]);

//   // ==========================================
//   // LOGOUT
//   // ==========================================

//   const logout = useCallback(async () => {
//     try {
//       if (user) {
//         await apiClient.post('/auth/logout');
//       }

//     } catch {
//       // Ignore logout network errors

//     } finally {
//       clearMemoryToken();

//       exitDemoSession();
//       clearColorSessionStorage();

//       setUser(null);
//       setColorUser(null);
//       setDemoSession(false);
//       setNotifications([]);
//       setUnreadCount(0);
//       setBlockedNotice(null);
//       setLoading(false);
//     }
//   }, [user, exitDemoSession]);

//   // ==========================================
//   // NOTIFICATIONS
//   // ==========================================

//   const markNotificationsRead = useCallback(
//     async (id = '') => {
//       if (!user) return;

//       try {
//         await apiClient.post(
//           '/wallet/notifications/read',
//           id ? { id } : {}
//         );

//         setNotifications((prev) =>
//           prev.map((n) =>
//             !id || n.id === id
//               ? { ...n, read: true }
//               : n
//           )
//         );

//         setUnreadCount((prev) =>
//           id ? Math.max(0, prev - 1) : 0
//         );

//       } catch {
//         // Ignore notification errors
//       }
//     },
//     [user]
//   );

//   // ==========================================
//   // UPDATE USER STATE
//   // ==========================================

//   const updateUserState = useCallback(
//     (nextUser) => {
//       if (!nextUser) return;

//       if (colorUser) {
//         setColorUser((prev) => ({
//           ...prev,
//           ...nextUser,
//           role: 'user',
//           authSource: 'color',
//         }));

//         return;
//       }

//       setUser(nextUser);
//     },
//     [colorUser]
//   );

//   // ==========================================
//   // AUTH CONTEXT VALUE
//   // ==========================================

//   const value = useMemo(
//     () => ({
//       user: user || colorUser,

//       colorUser,

//       demoSession,

//       hasWebsiteSession: Boolean(
//         user || colorUser
//       ),

//       isAuthenticated: Boolean(user),

//       isColorAuthenticated: Boolean(colorUser),

//       isSuperAdmin:
//         user?.role === 'superadmin',

//       isAdmin:
//         user?.role === 'admin' ||
//         user?.role === 'superadmin',

//       isSubAdmin:
//         user?.role === 'admin',

//       loading,

//       bootstrapRequired,

//       envPasscodeActive,

//       notifications,

//       unreadCount,

//       settings,

//       blockedNotice,

//       clearBlockedNotice: () =>
//         setBlockedNotice(null),

//       refreshMe,

//       login,

//       loginWithColorSession,

//       register,

//       bootstrapAdmin,

//       enterAdminSession,

//       enterDemoSession,

//       exitDemoSession,

//       logout,

//       markNotificationsRead,

//       updateUserState,

//       setSettings,
//     }),
//     [
//       user,
//       colorUser,
//       demoSession,
//       loading,
//       bootstrapRequired,
//       envPasscodeActive,
//       notifications,
//       unreadCount,
//       settings,
//       blockedNotice,
//       refreshMe,
//       login,
//       loginWithColorSession,
//       register,
//       bootstrapAdmin,
//       enterAdminSession,
//       enterDemoSession,
//       exitDemoSession,
//       logout,
//       markNotificationsRead,
//       updateUserState,
//     ]
//   );

//   return (
//     <AuthContext.Provider value={value}>
//       {children}
//     </AuthContext.Provider>
//   );
// }

// // ==========================================
// // USE AUTH HOOK
// // ==========================================

// export function useAuth() {
//   const ctx = useContext(AuthContext);

//   if (!ctx) {
//     throw new Error(
//       'useAuth must be used inside AuthProvider'
//     );
//   }
//   return ctx;
// }
