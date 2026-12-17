import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  registerUserApi,
  loginUserApi,
  fetchCurrentUserApi,
  updateSubscriptionApi,
  recordAnalysisApi,
} from '../services/api';

const AuthContext = createContext(null);

const STORAGE_KEY = 'legallens_auth_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY) || null);
  const [isLoading, setIsLoading] = useState(true);

  // Modal controls
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'register'
  const [authModalPrompt, setAuthModalPrompt] = useState(null);

  // Initialize session on mount
  useEffect(() => {
    async function initAuth() {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const currentUser = await fetchCurrentUserApi(token);
        setUser(currentUser);
      } catch (err) {
        console.warn('[Auth] Session validation failed:', err.message);
        localStorage.removeItem(STORAGE_KEY);
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, [token]);

  const login = async (email, password) => {
    const data = await loginUserApi({ email, password });
    localStorage.setItem(STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setIsAuthModalOpen(false);
    return data.user;
  };

  const register = async (name, email, password) => {
    const data = await registerUserApi({ name, email, password });
    localStorage.setItem(STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setIsAuthModalOpen(false);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  const updateSubscription = async (tier, billingCycle = 'monthly') => {
    if (!token) {
      throw new Error('Please sign in to update your subscription.');
    }
    const updatedUser = await updateSubscriptionApi(token, { tier, billingCycle });
    setUser(updatedUser);
    return updatedUser;
  };

  const recordAnalysis = async (analysisMeta) => {
    if (!token) return null;
    try {
      const updatedUser = await recordAnalysisApi(token, analysisMeta);
      if (updatedUser) {
        setUser(updatedUser);
      }
      return updatedUser;
    } catch {
      return null;
    }
  };

  const openAuthModal = (tab = 'login', promptMessage = null) => {
    setAuthModalTab(tab);
    setAuthModalPrompt(promptMessage);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthModalPrompt(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        updateSubscription,
        recordAnalysis,
        isAuthModalOpen,
        authModalTab,
        authModalPrompt,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
