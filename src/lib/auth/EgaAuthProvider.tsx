"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import * as authApi from "@/lib/api/authApi";
import * as egaApi from "@/lib/api/egaAuthApi";
import { ApiError, configureApiClient, refreshOnce } from "@/lib/api/client";
import type { AuthStatus, User } from "@/types/auth";
import { AuthContext } from "./AuthProvider";

/**
 * Session for ega.shikhor.net. It fills the same AuthContext the shared
 * pieces read (useAuth: status, user, logout, refreshUser), so the
 * registration form and file downloads work unchanged, but signs in only
 * by phone and refreshes over the EGA cookie. Email and Google login do not
 * exist on this site.
 */
interface EgaAuthValue {
  sendCode: (phone: string) => Promise<void>;
  /** Signs in (creating the account on first use); resolves to whether the
   * account still has no password, so the page can offer to set one. */
  verifyCode: (phone: string, otp: string) => Promise<{ newAccount: boolean; hasPassword: boolean }>;
  passwordLogin: (phone: string, password: string) => Promise<void>;
}

const EgaAuthContext = createContext<EgaAuthValue | null>(null);

export function useEgaAuth() {
  const ctx = useContext(EgaAuthContext);
  if (!ctx) throw new Error("useEgaAuth must be used within EgaAuthProvider");
  return ctx;
}

const REFRESH_SKEW_MS = 30_000;
const AUTH_STATUS_KEY = "ega_auth_status";

function broadcast(kind: "in" | "out") {
  try {
    localStorage.setItem(AUTH_STATUS_KEY, `${kind}:${Date.now()}`);
  } catch {
    // Cross-tab sync is a nicety.
  }
}

const notOnThisSite = async () => {
  throw new Error("Sign in with your phone number on this site.");
};

export function EgaAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const clearSession = useCallback(() => {
    clearTimer();
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const applyToken = useCallback((token: string, expiresAt: string) => {
    tokenRef.current = token;
    setAccessToken(token);
    clearTimer();
    const delay = Math.max(new Date(expiresAt).getTime() - Date.now() - REFRESH_SKEW_MS, 0);
    timer.current = setTimeout(() => void refreshOnce(), delay);
  }, []);

  const syncIdentity = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
      setStatus("authenticated");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) clearSession();
      throw err;
    }
  }, [clearSession]);

  const applySession = useCallback(
    async (token: string, expiresAt: string) => {
      applyToken(token, expiresAt);
      await syncIdentity();
      broadcast("in");
    },
    [applyToken, syncIdentity],
  );

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    try {
      const res = await egaApi.refresh();
      applyToken(res.access_token, res.access_token_expires_at);
      return res.access_token;
    } catch {
      clearSession();
      return null;
    }
  }, [applyToken, clearSession]);

  useEffect(() => {
    configureApiClient({ getAccessToken: () => tokenRef.current, refreshAccessToken, onAuthFailure: clearSession });
    void (async () => {
      const token = await refreshOnce();
      if (!token) return;
      try {
        await syncIdentity();
      } catch {
        clearSession();
      }
    })();
    return clearTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== AUTH_STATUS_KEY || !e.newValue) return;
      if (e.newValue.startsWith("out")) clearSession();
      else
        void refreshOnce().then((t) => {
          if (t) void syncIdentity();
        });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [clearSession, syncIdentity]);

  const sendCode = useCallback(async (phone: string) => {
    await egaApi.sendCode(phone);
  }, []);

  const verifyCode = useCallback(
    async (phone: string, otp: string) => {
      const res = await egaApi.verifyCode(phone, otp);
      await applySession(res.access_token, res.access_token_expires_at);
      return { newAccount: res.new_account, hasPassword: res.has_password };
    },
    [applySession],
  );

  const passwordLogin = useCallback(
    async (phone: string, password: string) => {
      const res = await egaApi.passwordLogin(phone, password);
      await applySession(res.access_token, res.access_token_expires_at);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await egaApi.logout();
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
    } finally {
      clearSession();
      broadcast("out");
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        accessToken,
        login: notOnThisSite,
        register: notOnThisSite,
        loginWithGoogle: notOnThisSite,
        logout,
        refreshUser: syncIdentity,
      }}
    >
      <EgaAuthContext.Provider value={{ sendCode, verifyCode, passwordLogin }}>{children}</EgaAuthContext.Provider>
    </AuthContext.Provider>
  );
}
