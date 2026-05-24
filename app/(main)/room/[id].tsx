import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Pressable,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { leaveRoom, getMyRoomMembers } from "@/api/rooms";
import { useRoomSocket, ConnectionStatus } from "@/hooks/useRoomSocket";
import { RoomMap } from "@/components/RoomMap";
import { Screen } from "@/components/Screen";
import { colors, fontSize, space, r } from "@/theme";

export default function RoomScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id: string;
    name: string;
    code: string;
    type: string;
    max_members: string;
    members_count: string;
    created_by: string;
    current_user_id: string;
  }>();

  const { id, name, code, type, max_members, members_count } = params;
  // Fall back to the navigation hint while /rooms/me is loading. Once the
  // server response comes in, it becomes the source of truth.
  const navIsCreator = params.created_by === params.current_user_id;
  const [isAdmin, setIsAdmin] = useState<boolean>(navIsCreator);
  const [serverMemberCount, setServerMemberCount] = useState<number | null>(
    null
  );

  const [leaving, setLeaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const { status, error, myLocation, members, memberCount, liveCount, reconnect } =
    useRoomSocket(id);

  const refreshMembership = useCallback(async () => {
    try {
      const list = await getMyRoomMembers();
      setServerMemberCount(list.length);
      const me = list.find((m) => m.user_id === params.current_user_id);
      if (me) setIsAdmin(me.is_admin);
    } catch {
      // non-fatal; we'll keep the nav-param hint
    }
  }, [params.current_user_id]);

  useEffect(() => {
    refreshMembership();
  }, [refreshMembership]);

  // Re-check membership whenever the roster changes so the count stays
  // accurate even if a socket message is missed.
  useEffect(() => {
    if (status === "connected") refreshMembership();
  }, [status, memberCount, refreshMembership]);

  const handleLeave = async () => {
    Alert.alert("Leave room", "Are you sure you want to leave this room?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: async () => {
          setLeaving(true);
          try {
            await leaveRoom();
            router.replace("/(main)/rooms");
          } catch (e: any) {
            Alert.alert("Error", e.message || "Failed to leave room");
          } finally {
            setLeaving(false);
          }
        },
      },
    ]);
  };

  const handleCloseRoom = async () => {
    Alert.alert(
      "Close room",
      "This will end the room for everyone. All members will be removed. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Close room",
          style: "destructive",
          onPress: async () => {
            setClosing(true);
            try {
              // When the admin leaves, the backend tears the room down and
              // every other client gets disconnected.
              await leaveRoom();
              router.replace("/(main)/rooms");
            } catch (e: any) {
              Alert.alert("Error", e.message || "Failed to close room");
            } finally {
              setClosing(false);
            }
          },
        },
      ]
    );
  };

  // Prefer live counts from the socket (room_state / member_joined / member_left),
  // and fall back to the snapshot from navigation params until the first message
  // arrives. /rooms/me is a tiebreaker before the socket connects.
  const snapshotCount =
    members_count && members_count !== "undefined"
      ? Number(members_count)
      : null;
  const displayedMemberCount =
    status === "connected"
      ? memberCount
      : serverMemberCount ?? snapshotCount ?? memberCount;

  return (
    <Screen>
      <View style={styles.container}>
      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, space(16)) + space(8) },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={fontSize(20)} color={colors.text} />
        </Pressable>
        <View style={styles.topActions}>
          {isAdmin && (
            <Pressable
              onPress={handleCloseRoom}
              disabled={closing || leaving}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && { opacity: 0.7 },
              ]}
              accessibilityLabel="Close room"
            >
              <Ionicons
                name="close-circle-outline"
                size={fontSize(16)}
                color={colors.danger}
              />
              <Text style={styles.leaveText}>
                {closing ? "Closing..." : "Close room"}
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={handleLeave}
            disabled={leaving || closing}
            style={({ pressed }) => [styles.leaveBtn, pressed && { opacity: 0.7 }]}
            accessibilityLabel="Leave room"
          >
            <Ionicons name="exit-outline" size={fontSize(16)} color={colors.danger} />
            <Text style={styles.leaveText}>{leaving ? "Leaving..." : "Leave"}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <ConnectionBadge status={status} />
          <Text style={styles.roomName}>{name}</Text>
          <Text style={styles.roomMeta}>
            {(type || "ride").charAt(0).toUpperCase() + (type || "ride").slice(1)}
            {" · "}
            {isAdmin ? "Host" : "Member"}
          </Text>
        </View>

        {/* Code panel — only for admin */}
        {isAdmin && (
          <View style={styles.codePanel}>
            <View style={{ flex: 1 }}>
              <Text style={styles.codeLabel}>Invite code</Text>
              <Text style={styles.codeValue} numberOfLines={1}>
                {code}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.copyBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Ionicons
                name="copy-outline"
                size={fontSize(16)}
                color={colors.text}
              />
              <Text style={styles.copyText}>Copy</Text>
            </Pressable>
          </View>
        )}

        {/* Map */}
        <View style={{ marginBottom: space(16) }}>
          <RoomMap
            myLocation={myLocation}
            members={members}
            isCreator={isAdmin}
          />
        </View>

        {/* Error / retry */}
        {error && (
          <Pressable style={styles.errorBanner} onPress={reconnect}>
            <Ionicons
              name="alert-circle-outline"
              size={fontSize(16)}
              color={colors.danger}
            />
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        )}

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard
            icon="people-outline"
            label="Members"
            value={`${displayedMemberCount} / ${max_members}`}
          />
          <StatCard
            icon="locate-outline"
            label="Live"
            value={`${liveCount}`}
          />
        </View>
      </ScrollView>
      </View>
    </Screen>
  );
}

function ConnectionBadge({ status }: { status: ConnectionStatus }) {
  const config: Record<
    ConnectionStatus,
    { color: string; label: string; bg: string }
  > = {
    idle: { color: colors.textMuted, label: "Idle", bg: colors.bgHover },
    "requesting-permission": {
      color: colors.warning,
      label: "Requesting permission",
      bg: "rgba(255, 182, 39, 0.1)",
    },
    connecting: {
      color: colors.warning,
      label: "Connecting",
      bg: "rgba(255, 182, 39, 0.1)",
    },
    connected: {
      color: colors.success,
      label: "Live",
      bg: "rgba(74, 222, 128, 0.1)",
    },
    disconnected: {
      color: colors.textMuted,
      label: "Disconnected",
      bg: colors.bgHover,
    },
    error: { color: colors.danger, label: "Error", bg: colors.dangerSoft },
  };
  const c = config[status];

  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: c.color }]} />
      <Text style={[styles.badgeText, { color: c.color }]}>{c.label}</Text>
    </View>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={fontSize(18)} color={colors.textDim} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: space(20),
    paddingBottom: space(16),
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(8),
  },
  iconBtn: {
    width: space(38),
    height: space(38),
    borderRadius: r(8),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  leaveBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space(14),
    height: space(38),
    borderRadius: r(8),
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: "rgba(255, 92, 122, 0.25)",
  },
  closeBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space(14),
    height: space(38),
    borderRadius: r(8),
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: "rgba(255, 92, 122, 0.25)",
  },
  leaveText: {
    fontSize: fontSize(13),
    fontWeight: "600",
    color: colors.danger,
    marginLeft: space(6),
  },
  scroll: { paddingHorizontal: space(20), paddingBottom: space(40) },
  header: { marginTop: space(8), marginBottom: space(20) },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space(10),
    paddingVertical: space(5),
    borderRadius: r(999),
    marginBottom: space(12),
  },
  badgeDot: {
    width: space(6),
    height: space(6),
    borderRadius: r(3),
    marginRight: space(6),
  },
  badgeText: { fontSize: fontSize(11), fontWeight: "600", letterSpacing: 0.3 },
  roomName: {
    fontSize: fontSize(28),
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -1,
    marginBottom: space(4),
  },
  roomMeta: { fontSize: fontSize(13), color: colors.textMuted },
  codePanel: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: r(16),
    padding: space(20),
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space(16),
  },
  codeLabel: {
    fontSize: fontSize(12),
    color: colors.textMuted,
    marginBottom: space(4),
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  codeValue: {
    fontSize: fontSize(22),
    fontWeight: "700",
    color: colors.text,
    letterSpacing: 2,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space(14),
    paddingVertical: space(9),
    borderRadius: r(8),
    backgroundColor: colors.bgHover,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    marginLeft: space(12),
  },
  copyText: {
    fontSize: fontSize(13),
    fontWeight: "600",
    color: colors.text,
    marginLeft: space(6),
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: "rgba(255, 92, 122, 0.25)",
    borderRadius: r(12),
    padding: space(14),
    marginBottom: space(16),
  },
  errorText: {
    flex: 1,
    fontSize: fontSize(13),
    color: colors.danger,
    marginLeft: space(8),
  },
  retryText: {
    fontSize: fontSize(13),
    fontWeight: "700",
    color: colors.danger,
  },
  statsRow: {
    flexDirection: "row",
    gap: space(12),
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: r(16),
    padding: space(18),
    borderWidth: 1,
    borderColor: colors.border,
  },
  statLabel: {
    fontSize: fontSize(12),
    color: colors.textMuted,
    marginTop: space(10),
    marginBottom: space(4),
  },
  statValue: {
    fontSize: fontSize(17),
    fontWeight: "600",
    color: colors.text,
    textTransform: "capitalize",
  },
});
