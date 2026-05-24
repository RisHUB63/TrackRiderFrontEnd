import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { colors, fontSize, space, r } from "@/theme";

export default function LoginScreen() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Required", "Please fill in all fields");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (e: any) {
      Alert.alert("Login Failed", e.message || "Something went wrong");
    } finally {
      setLoading(false);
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
          { paddingTop: Math.max(insets.top, space(16)) + space(16) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <Ionicons name="navigate" size={fontSize(22)} color={colors.primary} />
          </View>
          <Text style={styles.brandName}>TrackRider</Text>
        </View>

        <View style={styles.heroSection}>
          <Text style={styles.headline}>Sign in</Text>
          <Text style={styles.subhead}>
            Welcome back. Enter your credentials to continue.
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email address"
            placeholder="name@company.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            icon="mail-outline"
          />
          <Input
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            icon="lock-closed-outline"
          />
          <View style={{ height: space(8) }} />
          <Button title="Continue" onPress={handleLogin} loading={loading} />
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>New to TrackRider? </Text>
          <Link href="/(auth)/signup" style={styles.link}>
            Create account
          </Link>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  container: {
    flexGrow: 1,
    paddingHorizontal: space(28),
    paddingBottom: space(40),
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: space(44),
  },
  logoMark: {
    width: space(36),
    height: space(36),
    borderRadius: r(8),
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: space(10),
  },
  brandName: {
    fontSize: fontSize(17),
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.3,
  },
  heroSection: { marginBottom: space(36) },
  headline: {
    fontSize: fontSize(32),
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -1,
    marginBottom: space(8),
  },
  subhead: {
    fontSize: fontSize(15),
    color: colors.textDim,
    lineHeight: fontSize(22),
  },
  form: { marginBottom: space(28) },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: space(24),
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: {
    fontSize: fontSize(12),
    color: colors.textMuted,
    paddingHorizontal: space(14),
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  footerText: { color: colors.textDim, fontSize: fontSize(14) },
  link: {
    color: colors.primary,
    fontSize: fontSize(14),
    fontWeight: "600",
  },
});
