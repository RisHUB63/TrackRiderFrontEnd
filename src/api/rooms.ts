import { apiRequest } from "./client";
import { Room, CreateRoomPayload, JoinRoomPayload, RoomMember } from "@/types";

export function createRoom(payload: CreateRoomPayload): Promise<Room> {
  return apiRequest<Room>("/rooms", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function joinRoom(payload: JoinRoomPayload): Promise<Room> {
  return apiRequest<Room>("/rooms/join", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function leaveRoom(): Promise<void> {
  return apiRequest<void>("/rooms/leave", {
    method: "POST",
  });
}

export function getMyRoomMembers(): Promise<RoomMember[]> {
  return apiRequest<RoomMember[]>("/rooms/me");
}
