import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { createRoom, joinRoom } from "@/api/rooms";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { Room } from "@/types";
import { colors, fontSize, space, r } from "@/theme";

type Tab = "create" | "join";

export default function RoomsScreen() {
  const { logout, userId } = useAuth();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("create");

  const [roomName, setRoomName] = useState("");
  const [roomType, setRoomType] = useState("ride");
  const [maxMembers, setMaxMembers] = useState("10");
  const [createLoading, setCreateLoading] = useState(false);

  const [roomCode, setRoomCode] = useState("");
  const [joinLoading, setJoinLoading] = useState(false);

  const navigateToRoom = (room: Room) => {
    router.push({
      pathname: "/(main)/room/[id]",
      params: {
        id: room.id,
        name: room.name,
        code: room.code,
        type: room.type,
        max_members: String(room.max_members),
        members_count: String(room.members_count),
        created_by: room.created_by ?? "",
        current_user_id: userId ?? "",
      },
    });
  };

  const handleCreate = async () => {
    if (!roomName.trim()) {
      Alert.alert("Required", "Please enter a room name");
      return;
    }
    setCreateLoading(true);
    try {
      const room = await createRoom({
        name: roomName.trim(),
        type: roomType.trim() || "ride",
        max_members: parseInt(maxMembers, 10) || 10,
      });
      setRoomName("");
      navigateToRoom(room);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to create room");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!roomCode.trim()) {
      Alert.alert("Required", "Please enter a room code");
      return;
    }
    setJoinLoading(true);
    try {
      const room = await joinRoom({ code: roomCode.trim().toUpperCase() });
      setRoomCode("");
      navigateToRoom(room);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to join room");
    } finally {
      setJoinLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: Math.max(insets.top, space(16)) + space(12) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <View style={styles.logoMark}>
              <Ionicons
                name="navigate"
                size={fontSize(18)}
                color={colors.primary}
              />
            </View>
            <Text style={styles.brandName}>TrackRider</Text>
          </View>
          <Pressable
            onPress={logout}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && { opacity: 0.6 },
            ]}
            accessibilityLabel="Log out"
          >
            <Ionicons
              name="log-out-outline"
              size={fontSize(20)}
              color={colors.textDim}
            />
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Rooms</Text>
          <Text style={styles.heroSubtitle}>
            Create a new room or join an existing one with a code.
          </Text>
        </View>

        <View style={styles.segment}>
          <SegmentTab
            label="Create"
            icon="add-circle-outline"
            active={tab === "create"}
            onPress={() => setTab("create")}
          />
          <SegmentTab
            label="Join"
            icon="enter-outline"
            active={tab === "join"}
            onPress={() => setTab("join")}
          />
        </View>

        {tab === "create" ? (
          <View style={styles.panel}>
            <Input
              label="Room name"
              placeholder="Morning Ride"
              value={roomName}
              onChangeText={setRoomName}
              icon="bookmark-outline"
            />
            <Input
              label="Type"
              placeholder="ride"
              value={roomType}
              onChangeText={setRoomType}
              icon="pricetag-outline"
            />
            <Input
              label="Max members"
              placeholder="10"
              value={maxMembers}
              onChangeText={setMaxMembers}
              keyboardType="number-pad"
              icon="people-outline"
            />
            <View style={{ height: space(8) }} />
            <Button
              title="Create room"
              onPress={handleCreate}
              loading={createLoading}
              icon="arrow-forward"
            />
          </View>
        ) : (
          <View style={styles.panel}>
            <Input
              label="Room code"
              placeholder="T077YDJQ"
              value={roomCode}
              onChangeText={setRoomCode}
              autoCapitalize="characters"
              icon="key-outline"
            />
            <Text style={styles.hint}>
              Ask the room creator to share their 8-character code.
            </Text>
            <View style={{ height: space(16) }} />
            <Button
              title="Join room"
              onPress={handleJoin}
              loading={joinLoading}
              icon="arrow-forward"
            />
          </View>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function SegmentTab({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.segmentTab, active && styles.segmentTabActive]}
    >
      <Ionicons
        name={icon}
        size={fontSize(16)}
        color={active ? colors.text : colors.textMuted}
        style={{ marginRight: space(6) }}
      />
      <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  container: {
    paddingHorizontal: space(24),
    paddingBottom: space(40),
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: space(28),
  },
  brand: { flexDirection: "row", alignItems: "center" },
  logoMark: {
    width: space(30),
    height: space(30),
    borderRadius: r(8),
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: space(10),
  },
  brandName: {
    fontSize: fontSize(15),
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.2,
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
  hero: { marginBottom: space(32) },
  heroTitle: {
    fontSize: fontSize(32),
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -1,
    marginBottom: space(6),
  },
  heroSubtitle: {
    fontSize: fontSize(14),
    color: colors.textDim,
    lineHeight: fontSize(21),
  },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.bgCard,
    borderRadius: r(12),
    padding: space(4),
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space(24),
  },
  segmentTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: space(11),
    borderRadius: r(8),
  },
  segmentTabActive: {
    backgroundColor: colors.bgHover,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  segmentLabel: {
    fontSize: fontSize(14),
    fontWeight: "500",
    color: colors.textMuted,
  },
  segmentLabelActive: { color: colors.text, fontWeight: "600" },
  panel: {
    backgroundColor: colors.bgCard,
    borderRadius: r(16),
    padding: space(22),
    borderWidth: 1,
    borderColor: colors.border,
  },
  hint: {
    fontSize: fontSize(13),
    color: colors.textMuted,
    lineHeight: fontSize(19),
    marginTop: -space(6),
  },
});
