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

export default function SignupScreen() {
  const { signup } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Required", "Please fill in all fields");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Mismatch", "Passwords do not match");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Too short", "Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      await signup(email.trim(), password);
    } catch (e: any) {
      Alert.alert("Signup Failed", e.message || "Something went wrong");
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
          <Text style={styles.headline}>Create account</Text>
          <Text style={styles.subhead}>
            Get started in seconds. No credit card required.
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
            placeholder="At least 8 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            icon="lock-closed-outline"
          />
          <Input
            label="Confirm password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoComplete="new-password"
            icon="shield-checkmark-outline"
          />
          <View style={{ height: space(8) }} />
          <Button
            title="Create account"
            onPress={handleSignup}
            loading={loading}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login" style={styles.link}>
            Sign in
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
