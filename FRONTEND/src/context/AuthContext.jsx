import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { getStoredAdminToken, setStoredAdminToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    const token = getStoredAdminToken();
    try {
      const res = await adminService.me();
      setAdmin(res.data || null);
    } catch {
      if (token) setStoredAdminToken('');
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
    const handleExpired = () => {
      setAdmin(null);
      setStoredAdminToken('');
    };
    window.addEventListener('pixelit_recr_auth_expired', handleExpired);
    return () => window.removeEventListener('pixelit_recr_auth_expired', handleExpired);
  }, [checkSession]);

  const login = useCallback(async (username, password) => {
    const res = await adminService.login(username, password);
    if (res?.data?.token) {
      setStoredAdminToken(res.data.token);
    }
    setAdmin(res?.data?.admin || null);
    return res?.data?.admin;
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminService.logout();
    } catch {
      // ignore network error on logout
    }
    setStoredAdminToken('');
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        loading,
        login,
        logout,
        checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
