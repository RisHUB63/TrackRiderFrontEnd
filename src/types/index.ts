export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

export interface User {
  id: string;
  email: string;
}

export interface Room {
  id: string;
  name: string;
  type: string;
  code: string;
  max_members: number;
  members_count: number;
  created_by?: string;
}

export interface ApiError {
  message: string;
  statusCode: number;
}

export interface CreateRoomPayload {
  name: string;
  type: string;
  max_members: number;
}

export interface JoinRoomPayload {
  code: string;
}

export interface RoomMember {
  id: string;
  user_id: string;
  email: string;
  joined_at: string;
  is_admin: boolean;
}

export interface Location {
  lat: number;
  lng: number;
}

export interface MemberLocation extends Location {
  user_id: string;
  email?: string;
  updated_at?: number;
}

// WS message types
export interface RoomStateMember {
  user_id: string;
  email?: string;
  lat?: number;
  lng?: number;
}

// Client → Server
export type WsClientMessage =
  | {
      type: "location";
      lat: number;
      lng: number;
      speed?: number | null;
      heading?: number | null;
      ts?: number;
    }
  | { type: "message"; text: string }
  | { type: "pong" };

// Server → Client
export type WsMessage =
  | { type: "room_joined"; room_id: string; members: string[] }
  | { type: "member_joined"; user_id: string }
  | { type: "member_left"; user_id: string }
  | {
      type: "location";
      user_id: string;
      lat: number;
      lng: number;
      speed?: number | null;
      heading?: number | null;
      ts?: number;
    }
  | { type: "message"; user_id: string; text: string }
  | { type: "ping"; ts: number }
  | { type: "error"; detail: string };
