import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { api } from '../services/api';
import { useNavigate } from './RouterContext';

const AuthContext = createContext(null);

/**
 * Check whether a JWT token string is structurally valid and unexpired
 */
const isTokenValid = (token) => {
  if (!token || typeof token !== 'string') return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    let base64Url = parts[1];
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    if (payload && payload.exp) {
      const currentSec = Math.floor(Date.now() / 1000);
      return payload.exp > currentSec;
    }
    return true;
  } catch (e) {
    return false;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const navigate = useNavigate();

  // Restore authenticated session from localStorage on app mount
  useEffect(() => {
    const restoreSession = () => {
      const savedToken = api.getToken();
      const savedUser = api.getStoredUser();

      if (savedToken && savedUser && isTokenValid(savedToken)) {
        api.setSession(savedToken, savedUser);
        setToken(savedToken);
        setUser(savedUser);
      } else {
        api.clearSession();
        setToken(null);
        setUser(null);
      }
      setLoading(false);
    };

    restoreSession();

    const unsubscribe = api.onSessionExpired((message, expiredUser) => {
      const role = expiredUser?.role;
      setUser(null);
      setToken(null);
      setAuthError(message);
      if (role === 'admin' || role === 'technician') {
        navigate('/staff/login');
      } else {
        navigate('/login');
      }
    });

    return unsubscribe;
  }, [navigate]);

  const login = async (username, password, portal) => {
    setAuthError('');
    try {
      const result = await authService.login(username, password, portal);
      setUser(result.user);
      setToken(result.token);
      return result.user;
    } catch (err) {
      setAuthError(err.message || 'Invalid username or password.');
      throw err;
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    setAuthError('');
    if (!user) throw new Error('No user logged in');
    try {
      const updatedUser = await authService.changePassword(user.id, currentPassword, newPassword);
      setUser(updatedUser);
      return updatedUser;
    } catch (err) {
      setAuthError(err.message || 'Failed to change password');
      throw err;
    }
  };

  const logout = async (targetPath) => {
    const currentRole = user?.role;
    await authService.logout();
    setUser(null);
    setToken(null);
    setAuthError('');
    if (targetPath) {
      navigate(targetPath);
    } else if (currentRole === 'admin' || currentRole === 'technician') {
      navigate('/staff/login');
    } else {
      navigate('/login');
    }
  };

  const clearError = () => setAuthError('');

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authError,
        login,
        changePassword,
        logout,
        clearError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
