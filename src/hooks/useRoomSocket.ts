import { useEffect, useRef, useState, useCallback } from "react";
import * as Location from "expo-location";
import { Platform } from "react-native";
import { getWsToken } from "@/api/ws";
import { MemberLocation, WsMessage, Location as LocationType } from "@/types";

const WS_BASE = "wss://trackriderbackend-production.up.railway.app";
const TOKEN_REFRESH_BUFFER_MS = 30_000; // refetch if <30s left
const MAX_RECONNECT_ATTEMPTS = 5;

export type ConnectionStatus =
  | "idle"
  | "requesting-permission"
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

interface MemberInfo {
  user_id: string;
  hasLocation: boolean;
}

interface UseRoomSocketResult {
  status: ConnectionStatus;
  error: string | null;
  myLocation: LocationType | null;
  members: Record<string, MemberLocation>;
  /** All members currently in the room (joined, with or without a location yet). */
  roster: Record<string, MemberInfo>;
  /** Total members in room including self. */
  memberCount: number;
  /** Members currently sharing a live location, including self if we have a fix. */
  liveCount: number;
  reconnect: () => void;
}

// Module-scoped ws-token cache so re-renders don't trigger refetches.
let cachedToken: { token: string; expiresAt: number } | null = null;

async function getValidWsToken(forceRefresh = false): Promise<string> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedToken &&
    cachedToken.expiresAt - now > TOKEN_REFRESH_BUFFER_MS
  ) {
    return cachedToken.token;
  }
  const { ws_token, expires_in_seconds } = await getWsToken();
  cachedToken = {
    token: ws_token,
    expiresAt: now + expires_in_seconds * 1000,
  };
  return ws_token;
}

export function useRoomSocket(roomId: string | undefined): UseRoomSocketResult {
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [myLocation, setMyLocation] = useState<LocationType | null>(null);
  const [members, setMembers] = useState<Record<string, MemberLocation>>({});
  const [roster, setRoster] = useState<Record<string, MemberInfo>>({});

  const wsRef = useRef<WebSocket | null>(null);
  const watchSubRef = useRef<Location.LocationSubscription | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const permissionGrantedRef = useRef(false);
  const isMountedRef = useRef(true);
  const hasFixRef = useRef(false);
  const myLocationRef = useRef<LocationType | null>(null);

  const upsertRoster = useCallback(
    (userId: string, patch: Partial<MemberInfo>) => {
      setRoster((prev) => ({
        ...prev,
        [userId]: {
          user_id: userId,
          hasLocation: patch.hasLocation ?? prev[userId]?.hasLocation ?? false,
        },
      }));
    },
    []
  );

  const handleMessage = useCallback(
    (msg: WsMessage) => {
      switch (msg.type) {
        case "room_joined": {
          const nextRoster: Record<string, MemberInfo> = {};
          for (const userId of msg.members) {
            nextRoster[userId] = { user_id: userId, hasLocation: false };
          }
          setRoster(nextRoster);
          // Drop stale member-location entries for users no longer in the room.
          setMembers((prev) => {
            const next: Record<string, MemberLocation> = {};
            for (const id of Object.keys(prev)) {
              if (id in nextRoster) next[id] = prev[id];
            }
            return next;
          });
          break;
        }
        case "member_joined":
          upsertRoster(msg.user_id, { hasLocation: false });
          break;
        case "member_left":
          setMembers((prev) => {
            const next = { ...prev };
            delete next[msg.user_id];
            return next;
          });
          setRoster((prev) => {
            const next = { ...prev };
            delete next[msg.user_id];
            return next;
          });
          break;
        case "location":
          upsertRoster(msg.user_id, { hasLocation: true });
          setMembers((prev) => ({
            ...prev,
            [msg.user_id]: {
              user_id: msg.user_id,
              lat: msg.lat,
              lng: msg.lng,
              updated_at: Date.now(),
            },
          }));
          break;
        case "ping": {
          // Server-driven heartbeat: must reply with pong or it'll close us
          // with 1001 heartbeat_timeout.
          const ws = wsRef.current;
          if (ws && ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: "pong" }));
            } catch {
              // ignore
            }
          }
          break;
        }
        case "message":
          // Chat messages — not surfaced in this UI yet.
          break;
        case "error":
          setError(msg.detail);
          break;
      }
    },
    [upsertRoster]
  );

  const cleanupSocket = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      // 1000 = normal closure
      try {
        wsRef.current.close(1000, "client_unmount");
      } catch {
        wsRef.current.close();
      }
      wsRef.current = null;
    }
  }, []);

  const cleanupAll = useCallback(() => {
    cleanupSocket();
    watchSubRef.current?.remove();
    watchSubRef.current = null;
  }, [cleanupSocket]);

  const ensurePermission = useCallback(async (): Promise<boolean> => {
    if (permissionGrantedRef.current) return true;
    setStatus("requesting-permission");
    const { status: permStatus } =
      await Location.requestForegroundPermissionsAsync();
    if (permStatus !== "granted") {
      setError("Location permission denied");
      setStatus("error");
      return false;
    }
    permissionGrantedRef.current = true;
    return true;
  }, []);

  const sendLocation = useCallback(
    (
      latitude: number,
      longitude: number,
      speed?: number | null,
      heading?: number | null
    ) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(
            JSON.stringify({
              type: "location",
              lat: latitude,
              lng: longitude,
              speed: speed ?? null,
              heading: heading ?? null,
              ts: Date.now() / 1000,
            })
          );
        } catch {
          // onclose will handle reconnect
        }
      }
    },
    []
  );

  const pushLocation = useCallback(
    (
      latitude: number,
      longitude: number,
      speed?: number | null,
      heading?: number | null
    ) => {
      if (!isMountedRef.current) return;
      hasFixRef.current = true;
      const next = { lat: latitude, lng: longitude };
      myLocationRef.current = next;
      setMyLocation(next);
      sendLocation(latitude, longitude, speed, heading);
    },
    [sendLocation]
  );

  const ensureLocationWatcher = useCallback(async () => {
    if (watchSubRef.current) return; // already watching

    try {
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        setError(
          "Location services are off. Enable GPS to share your position."
        );
      }
    } catch {
      // non-fatal
    }

    try {
      const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
      if (last) {
        pushLocation(
          last.coords.latitude,
          last.coords.longitude,
          last.coords.speed,
          last.coords.heading
        );
      }
    } catch {
      // ignore
    }

    try {
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      pushLocation(
        current.coords.latitude,
        current.coords.longitude,
        current.coords.speed,
        current.coords.heading
      );
    } catch (e: any) {
      if (isMountedRef.current && !hasFixRef.current) {
        setError(e?.message || "Could not get current location");
      }
    }

    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 3000,
        distanceInterval: 5,
        mayShowUserSettingsDialog: true,
      },
      (loc) =>
        pushLocation(
          loc.coords.latitude,
          loc.coords.longitude,
          loc.coords.speed,
          loc.coords.heading
        )
    );
    watchSubRef.current = sub;
  }, [pushLocation]);

  const openSocket = useCallback(
    async (forceTokenRefresh = false) => {
      if (!roomId) return;
      if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;

      setStatus("connecting");
      const token = await getValidWsToken(forceTokenRefresh);
      const ws = new WebSocket(
        `${WS_BASE}/api/v1/ws?token=${encodeURIComponent(
          token
        )}&room_id=${encodeURIComponent(roomId)}`
      );
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isMountedRef.current) return;
        reconnectAttemptRef.current = 0;
        setStatus("connected");
        setError(null);
        // Re-broadcast our last fix so other members see us immediately on
        // reconnect, instead of waiting for the next GPS tick.
        const last = myLocationRef.current;
        if (last) sendLocation(last.lat, last.lng);
      };

      ws.onmessage = (event) => {
        try {
          handleMessage(JSON.parse(event.data) as WsMessage);
        } catch {
          // ignore malformed payloads
        }
      };

      ws.onerror = () => {
        if (!isMountedRef.current) return;
        setError("Connection error");
      };

      ws.onclose = (event) => {
        if (!isMountedRef.current) return;
        setStatus("disconnected");

        // Always log close code so we can diagnose disconnects in
        // release builds via `adb logcat | grep ReactNativeJS`.
        console.log(
          `[ws] closed code=${event.code} reason=${event.reason || "(none)"}`
        );

        // 1008 = auth/membership rejected before accept → refresh ws-token.
        // 4001 = server killed our old session because we opened a new one;
        //        no point reconnecting from this stale socket.
        // 1000 = normal client close (e.g. unmount); don't reconnect.
        const isAuthFailure = event.code === 1008;
        const isReplaced = event.code === 4001;
        const isNormal = event.code === 1000;

        if (isAuthFailure) cachedToken = null;
        if (isReplaced || isNormal) {
          if (isReplaced) setError("Session replaced by another device");
          return;
        }

        if (reconnectAttemptRef.current < MAX_RECONNECT_ATTEMPTS) {
          const attempt = ++reconnectAttemptRef.current;
          const delay = Math.min(1000 * Math.pow(2, attempt), 15000);
          reconnectTimerRef.current = setTimeout(() => {
            openSocket(isAuthFailure).catch(() => {
              setStatus("error");
              setError("Failed to reconnect");
            });
          }, delay);
        } else {
          setStatus("error");
          setError("Connection lost. Tap to retry.");
        }
      };
    },
    [roomId, handleMessage, sendLocation]
  );

  const start = useCallback(async () => {
    if (!roomId) return;
    try {
      const granted = await ensurePermission();
      if (!granted) return;
      await ensureLocationWatcher();
      await openSocket();
    } catch (e: any) {
      setStatus("error");
      setError(e?.message || "Failed to start");
    }
  }, [roomId, ensurePermission, ensureLocationWatcher, openSocket]);

  useEffect(() => {
    isMountedRef.current = true;

    if (Platform.OS === "web") {
      setStatus("error");
      setError("Live tracking not supported on web. Use the iOS/Android app.");
      return;
    }

    start();

    return () => {
      isMountedRef.current = false;
      cleanupAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const reconnect = useCallback(() => {
    reconnectAttemptRef.current = 0;
    cachedToken = null; // force token refresh on manual retry
    cleanupSocket();
    setError(null);
    openSocket(true).catch((e) => {
      setStatus("error");
      setError(e?.message || "Failed to reconnect");
    });
  }, [cleanupSocket, openSocket]);

  const memberCount = Object.keys(roster).length + 1; // include self
  const liveCount =
    Object.keys(members).length + (myLocation && hasFixRef.current ? 1 : 0);

  return {
    status,
    error,
    myLocation,
    members,
    roster,
    memberCount,
    liveCount,
    reconnect,
  };
}
