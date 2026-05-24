import React from "react";
import { View, StyleSheet, ViewStyle, Platform } from "react-native";
import { colors, MAX_CONTENT_WIDTH } from "@/theme";

interface Props {
  children: React.ReactNode;
  style?: ViewStyle;
}

/**
 * Outer screen wrapper. On web, constrains the content to a phone-like width
 * so layouts don't stretch on desktop browsers.
 */
export function Screen({ children, style }: Props) {
  return (
    <View style={styles.outer}>
      <View style={[styles.inner, style]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
  },
  inner: {
    flex: 1,
    width: "100%",
    maxWidth: Platform.OS === "web" ? MAX_CONTENT_WIDTH : "100%",
    backgroundColor: colors.bg,
  },
});
