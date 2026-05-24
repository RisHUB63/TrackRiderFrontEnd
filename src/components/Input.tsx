import React, { useState } from "react";
import {
  TextInput,
  View,
  Text,
  StyleSheet,
  TextInputProps,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, fontSize, space, r } from "@/theme";

interface Props extends TextInputProps {
  label: string;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function Input({ label, error, icon, ...props }: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.wrapper,
          focused && styles.focused,
          error && styles.errored,
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={fontSize(18)}
            color={focused ? colors.primary : colors.textMuted}
            style={{ marginRight: space(12) }}
          />
        )}
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.textFaint}
          accessibilityLabel={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          underlineColorAndroid="transparent"
          selectionColor={colors.primary}
          {...props}
        />
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: space(18) },
  label: {
    fontSize: fontSize(13),
    fontWeight: "500",
    color: colors.textDim,
    marginBottom: space(8),
  },
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    height: space(52),
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: r(12),
    backgroundColor: colors.bgInput,
    paddingHorizontal: space(16),
  },
  focused: {
    borderColor: colors.primary,
    backgroundColor: colors.bgCard,
  },
  errored: { borderColor: colors.danger },
  input: {
    flex: 1,
    fontSize: fontSize(15),
    color: colors.text,
    fontWeight: "500",
    // Remove default outline on web; align line-height across platforms
    ...(Platform.OS === "web" ? ({ outlineWidth: 0 } as any) : {}),
    paddingVertical: 0,
  },
  error: {
    color: colors.danger,
    fontSize: fontSize(12),
    marginTop: space(6),
  },
});
