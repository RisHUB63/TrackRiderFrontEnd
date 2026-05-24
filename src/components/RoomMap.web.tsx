import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Location, MemberLocation } from "@/types";
import { colors, fontSize, space, r } from "@/theme";

interface Props {
  myLocation: Location | null;
  members: Record<string, MemberLocation>;
  isCreator: boolean;
}

export function RoomMap({ myLocation, members }: Props) {
  return (
    <View style={styles.fallback}>
      <Ionicons name="map-outline" size={fontSize(40)} color={colors.textFaint} />
      <Text style={styles.fallbackTitle}>Map preview unavailable on web</Text>
      <Text style={styles.fallbackDesc}>
        Open the app on iOS or Android to see live locations on the map.
      </Text>
      {myLocation && (
        <View style={styles.coordsBlock}>
          <Text style={styles.coordsLabel}>You</Text>
          <Text style={styles.coordsValue}>
            {myLocation.lat.toFixed(5)}, {myLocation.lng.toFixed(5)}
          </Text>
        </View>
      )}
      {Object.values(members).map((m) => (
        <View key={m.user_id} style={styles.coordsBlock}>
          <Text style={styles.coordsLabel}>
            {m.email || m.user_id.slice(0, 8)}
          </Text>
          <Text style={styles.coordsValue}>
            {m.lat.toFixed(5)}, {m.lng.toFixed(5)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    height: space(280),
    borderRadius: r(16),
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
    backgroundColor: colors.bgInput,
    alignItems: "center",
    justifyContent: "center",
    padding: space(20),
  },
  fallbackTitle: {
    fontSize: fontSize(15),
    fontWeight: "600",
    color: colors.text,
    marginTop: space(12),
    textAlign: "center",
  },
  fallbackDesc: {
    fontSize: fontSize(13),
    color: colors.textDim,
    marginTop: space(6),
    textAlign: "center",
    lineHeight: fontSize(19),
  },
  coordsBlock: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignSelf: "stretch",
    marginTop: space(8),
    paddingHorizontal: space(12),
  },
  coordsLabel: { fontSize: fontSize(12), color: colors.textMuted },
  coordsValue: {
    fontSize: fontSize(12),
    color: colors.text,
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace" }),
  },
});
