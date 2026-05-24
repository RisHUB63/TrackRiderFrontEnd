/**
 * Decode a JWT payload. Returns null if invalid.
 * Note: this does NOT verify the signature — only used to read claims client-side.
 */
export function decodeJwt<T = Record<string, any>>(token: string): T | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload + "==".slice(0, (4 - (payload.length % 4)) % 4);
    const decoded =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export function getUserIdFromToken(token: string): string | null {
  const payload = decodeJwt<{ sub?: string }>(token);
  return payload?.sub ?? null;
}
