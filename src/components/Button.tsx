import React from "react";
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, fontSize, space, r } from "@/theme";

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  style?: ViewStyle;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function Button({
  title,
  onPress,
  loading,
  variant = "primary",
  style,
  icon,
}: Props) {
  const variantStyle = {
    primary: { bg: styles.primary, text: styles.primaryText },
    secondary: { bg: styles.secondary, text: styles.secondaryText },
    ghost: { bg: styles.ghost, text: styles.ghostText },
    danger: { bg: styles.danger, text: styles.dangerText },
  }[variant];

  const iconColor =
    variant === "primary"
      ? "#fff"
      : variant === "danger"
      ? colors.danger
      : colors.text;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        variantStyle.bg,
        pressed && styles.pressed,
        style,
      ]}
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? "#fff" : colors.text}
          size="small"
        />
      ) : (
        <View style={styles.content}>
          {icon && (
            <Ionicons
              name={icon}
              size={fontSize(18)}
              color={iconColor}
              style={{ marginRight: space(8) }}
            />
          )}
          <Text style={[styles.text, variantStyle.text]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: space(52),
    borderRadius: r(12),
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space(24),
  },
  content: { flexDirection: "row", alignItems: "center" },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  primary: { backgroundColor: colors.primary },
  secondary: {
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  ghost: { backgroundColor: "transparent" },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: "rgba(255, 92, 122, 0.3)",
  },
  text: {
    fontSize: fontSize(15),
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  primaryText: { color: "#fff" },
  secondaryText: { color: colors.text },
  ghostText: { color: colors.textDim },
  dangerText: { color: colors.danger },
});
