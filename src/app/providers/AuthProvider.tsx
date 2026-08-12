import React, { ReactNode, createContext, useContext, useState, useEffect } from 'react';
import { checkSession, storeSession, logout as authLogout, giveConsent as authGiveConsent, registerDeviceToken as authRegisterDeviceToken, login as authLogin, register as authRegister, verifyEmail as authVerifyEmail, googleLogin as authGoogleLogin } from './authService';

export interface AuthContextValue {
  user: { id: string; email: string; name?: string; avatarUrl?: string } | null;
  loading: boolean;
  sessionReady: boolean;
  consentGiven: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, timezone: string) => Promise<{ message: string; userId: string }>;
  logout: () => Promise<void>;
  registerDeviceToken: (token: string) => Promise<void>;
  giveConsent: () => Promise<void>;
  googleLogin: (idToken: string) => Promise<void>;
  verifyEmail: (token: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  sessionReady: false,
  consentGiven: false,
  login: async () => {},
  register: async () => ({ message: '', userId: '' }),
  logout: async () => {},
  registerDeviceToken: async () => {},
  giveConsent: async () => {},
  googleLogin: async () => {},
  verifyEmail: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthContextValue['user']>(null);
  const [loading, setLoading] = useState(true);
  const [consentGiven, setConsentGiven] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    initializeSession();
  }, []);

  async function initializeSession() {
    setSessionReady(false);
    try {
      const result = await checkSession();
      if (result) {
        setUser(result.user);
        setConsentGiven(result.consentGiven);
      }
    } catch (e) {
      console.error('Session initialization failed:', e);
    } finally {
      setLoading(false);
      setSessionReady(true);
    }
  }

  async function login(email: string, password: string) {
    const data = await authLogin(email, password);
    const result = await storeSession(data);
    setUser(result.user);
    setConsentGiven(result.consentGiven);
  }

  async function googleLogin(idToken: string) {
    const data = await authGoogleLogin(idToken);
    const result = await storeSession(data);
    setUser(result.user);
    setConsentGiven(result.consentGiven);
  }

  async function register(email: string, password: string, timezone: string) {
    return authRegister(email, password, timezone);
  }

  async function giveConsent() {
    await authGiveConsent();
    setConsentGiven(true);
  }

  async function logout() {
    await authLogout();
    setUser(null);
    setConsentGiven(false);
    setSessionReady(true);
  }

  async function registerDeviceToken(token: string) {
    await authRegisterDeviceToken(token);
  }

  async function verifyEmail(token: string) {
    await authVerifyEmail(token);
  }

  return (
    <AuthContext.Provider value={{ user, loading, sessionReady, consentGiven, login, register, logout, registerDeviceToken, giveConsent, googleLogin, verifyEmail }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
