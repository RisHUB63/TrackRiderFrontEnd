import { apiRequest } from "./client";

export interface WsTokenResponse {
  ws_token: string;
  expires_in_seconds: number;
}

export function getWsToken(): Promise<WsTokenResponse> {
  return apiRequest<WsTokenResponse>("/auth/ws-token", { method: "POST" });
}
