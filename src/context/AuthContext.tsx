import React, { createContext, useContext, useEffect, useState } from "react";
import { router } from "expo-router";
import { login as apiLogin, signup as apiSignup, logout as apiLogout } from "@/api/auth";
import {
  saveTokens,
  clearTokens,
  loadTokens,
  getCurrentUserId,
} from "@/api/client";

interface AuthState {
  isLoading: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    loadTokens().then((t) => {
      setIsAuthenticated(!!t);
      setUserId(getCurrentUserId());
      setIsLoading(false);
    });
  }, []);

  const login = async (email: string, password: string) => {
    // Clear any stale tokens so the login request goes out clean and the
    // app state matches the server's view after we save the new ones.
    await clearTokens();
    const tokens = await apiLogin(email, password);
    await saveTokens(tokens);
    setIsAuthenticated(true);
    setUserId(getCurrentUserId());
    router.replace("/(main)/rooms");
  };

  const signup = async (email: string, password: string) => {
    await clearTokens();
    // Backend signup returns the user record, not tokens. Log in right
    // after to get the access/refresh pair.
    await apiSignup(email, password);
    const tokens = await apiLogin(email, password);
    await saveTokens(tokens);
    setIsAuthenticated(true);
    setUserId(getCurrentUserId());
    router.replace("/(main)/rooms");
  };

  const logout = async () => {
    // Best-effort server-side logout. We always clear locally, even if the
    // request fails (e.g. token already expired or no network), so the user
    // doesn't get stuck on the main screen.
    try {
      await apiLogout();
    } catch {
      // ignore
    }
    await clearTokens();
    setIsAuthenticated(false);
    setUserId(null);
    router.replace("/(auth)/login");
  };

  return (
    <AuthContext.Provider
      value={{ isLoading, isAuthenticated, userId, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
