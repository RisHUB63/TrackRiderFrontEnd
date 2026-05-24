import { Platform } from "react-native";
import { AuthTokens } from "@/types";
import { getUserIdFromToken } from "@/utils/jwt";

const BASE_URL = "https://track-rider-backend.vercel.app/api/v1";

let tokens: AuthTokens | null = null;

export function getCurrentUserId(): string | null {
  if (!tokens?.access_token) return null;
  return getUserIdFromToken(tokens.access_token);
}

// Platform-aware storage (SecureStore on native, localStorage on web)
const storage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === "web") {
      return localStorage.getItem(key);
    }
    const SecureStore = await import("expo-secure-store");
    return SecureStore.getItemAsync(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
      localStorage.setItem(key, value);
      return;
    }
    const SecureStore = await import("expo-secure-store");
    await SecureStore.setItemAsync(key, value);
  },
  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === "web") {
      localStorage.removeItem(key);
      return;
    }
    const SecureStore = await import("expo-secure-store");
    await SecureStore.deleteItemAsync(key);
  },
};

export async function loadTokens(): Promise<AuthTokens | null> {
  const access = await storage.getItem("access_token");
  const refresh = await storage.getItem("refresh_token");
  if (access && refresh) {
    tokens = { access_token: access, refresh_token: refresh };
    return tokens;
  }
  return null;
}

export async function saveTokens(t: AuthTokens): Promise<void> {
  if (
    !t ||
    typeof t.access_token !== "string" ||
    typeof t.refresh_token !== "string"
  ) {
    throw new Error(
      "Auth response missing access_token/refresh_token. Got: " +
        JSON.stringify(t)
    );
  }
  tokens = t;
  await storage.setItem("access_token", t.access_token);
  await storage.setItem("refresh_token", t.refresh_token);
}

export async function clearTokens(): Promise<void> {
  tokens = null;
  await storage.deleteItem("access_token");
  await storage.deleteItem("refresh_token");
}

async function refreshAccessToken(): Promise<string | null> {
  if (!tokens?.refresh_token) return null;
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    await saveTokens(data);
    return data.access_token;
  } catch {
    return null;
  }
}

const AUTH_ENDPOINTS = ["/auth/login", "/auth/signup", "/auth/refresh"];

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const isAuthEndpoint = AUTH_ENDPOINTS.some((e) => endpoint.startsWith(e));
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  // Don't send a stale Bearer token on auth endpoints — the backend's auth
  // middleware will 401 on bad tokens before /auth/login ever runs.
  if (!isAuthEndpoint && tokens?.access_token) {
    headers["Authorization"] = `Bearer ${tokens.access_token}`;
  }

  let res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

  // If 401 on a non-auth endpoint, try refreshing the token once.
  if (!isAuthEndpoint && res.status === 401 && tokens?.refresh_token) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${res.status}`);
  }

  return res.json();
}
