import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { router } from "expo-router";
import { useData } from "@/lib/data-context";
import Colors from "@/constants/colors";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useData();
  const c = Colors.dark;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isRegister, setIsRegister] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) return;
    setIsLoading(true);
    const success = await login(email, password);
    setIsLoading(false);
    if (success) {
      router.replace("/(tabs)");
    }
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <LinearGradient
        colors={["#1A0A3E", "#0A0A1A", "#0A1A2E"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.orb1, { opacity: 0.15 }]} />
      <View style={[styles.orb2, { opacity: 0.1 }]} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + webTopInset + 60, paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(600).delay(100)} style={styles.branding}>
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={[c.primary, c.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoGradient}
              >
                <Ionicons name="sparkles" size={28} color="#FFF" />
              </LinearGradient>
            </View>
            <Text style={styles.brandName}>Hala AI</Text>
            <Text style={[styles.brandSub, { color: c.textSecondary }]}>
              Agent Management Platform
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInUp.duration(600).delay(300)} style={[styles.formCard, { backgroundColor: c.glassBg, borderColor: c.glassStroke }]}>
            <Text style={[styles.formTitle, { color: c.text }]}>
              {isRegister ? "Create Account" : "Welcome Back"}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Email</Text>
              <View style={[styles.inputWrapper, { backgroundColor: c.inputBg, borderColor: c.border }]}>
                <Ionicons name="mail-outline" size={18} color={c.textTertiary} />
                <TextInput
                  style={[styles.input, { color: c.text }]}
                  placeholder="admin@hala.ai"
                  placeholderTextColor={c.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Password</Text>
              <View style={[styles.inputWrapper, { backgroundColor: c.inputBg, borderColor: c.border }]}>
                <Ionicons name="lock-closed-outline" size={18} color={c.textTertiary} />
                <TextInput
                  style={[styles.input, { color: c.text }]}
                  placeholder="Enter password"
                  placeholderTextColor={c.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                  <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color={c.textTertiary} />
                </Pressable>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [styles.loginBtn, { opacity: pressed ? 0.85 : 1 }]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <LinearGradient
                colors={[c.primary, "#5A52E0"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.loginGradient}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.loginText}>
                    {isRegister ? "Sign Up" : "Sign In"}
                  </Text>
                )}
              </LinearGradient>
            </Pressable>

            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
              <Text style={[styles.dividerText, { color: c.textTertiary }]}>or</Text>
              <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
            </View>

            <Pressable style={[styles.googleBtn, { borderColor: c.border }]}>
              <Ionicons name="logo-google" size={18} color={c.textSecondary} />
              <Text style={[styles.googleText, { color: c.textSecondary }]}>Continue with Google</Text>
            </Pressable>

            <Pressable onPress={() => setIsRegister(!isRegister)} style={styles.toggleAuth}>
              <Text style={[styles.toggleText, { color: c.textSecondary }]}>
                {isRegister ? "Already have an account? " : "Don't have an account? "}
                <Text style={{ color: c.primary, fontFamily: "Inter_600SemiBold" }}>
                  {isRegister ? "Sign In" : "Sign Up"}
                </Text>
              </Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  orb1: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#6C63FF",
    top: -80,
    right: -80,
  },
  orb2: {
    position: "absolute",
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: "#00D4FF",
    bottom: -60,
    left: -60,
  },
  branding: {
    alignItems: "center",
    marginBottom: 36,
  },
  logoContainer: {
    marginBottom: 16,
  },
  logoGradient: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
    marginBottom: 4,
  },
  brandSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  formCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
  },
  formTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    marginBottom: 24,
    textAlign: "center",
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  loginBtn: {
    marginTop: 8,
    borderRadius: 12,
    overflow: "hidden",
  },
  loginGradient: {
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  loginText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  googleText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  toggleAuth: {
    marginTop: 16,
    alignItems: "center",
  },
  toggleText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
