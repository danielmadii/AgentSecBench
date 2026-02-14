import React from "react";
import { View, Text, StyleSheet, ScrollView, Platform, Pressable, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useData } from "@/lib/data-context";
import GlassCard from "@/components/GlassCard";

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}

function SettingRow({ icon, iconColor, label, value, onPress, danger }: SettingRowProps) {
  const c = Colors.dark;
  return (
    <Pressable
      style={({ pressed }) => [styles.settingRow, { opacity: pressed && onPress ? 0.7 : 1 }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={[styles.settingIcon, { backgroundColor: iconColor + "20" }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingLabel, { color: danger ? c.accentRed : c.text }]}>{label}</Text>
        {value && <Text style={[styles.settingValue, { color: c.textTertiary }]}>{value}</Text>}
      </View>
      {onPress && <Ionicons name="chevron-forward" size={16} color={c.textTertiary} />}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const c = Colors.dark;
  const { logout, userName, userEmail } = useData();
  const webTop = Platform.OS === "web" ? 67 : 0;

  const handleLogout = () => {
    if (Platform.OS === "web") {
      logout();
      return;
    }
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  };

  const handleDeleteAccount = () => {
    if (Platform.OS === "web") return;
    Alert.alert(
      "Delete Account",
      "This action cannot be undone. All your data will be permanently deleted.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => {} },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={StyleSheet.absoluteFill} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + webTop + 16, paddingBottom: insets.bottom + 100 }]}
      >
        <Animated.View entering={FadeInDown.duration(400).delay(100)}>
          <Text style={[styles.title, { color: c.text }]}>Settings</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(150)}>
          <GlassCard style={styles.profileCard}>
            <View style={styles.profileRow}>
              <View style={[styles.profileAvatar, { backgroundColor: c.primary + "30" }]}>
                <Text style={[styles.profileAvatarText, { color: c.primary }]}>
                  {userName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={[styles.profileName, { color: c.text }]}>{userName}</Text>
                <Text style={[styles.profileEmail, { color: c.textSecondary }]}>{userEmail}</Text>
              </View>
              <View style={[styles.planBadge, { backgroundColor: c.primary + "20" }]}>
                <Text style={[styles.planText, { color: c.primary }]}>Pro</Text>
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(200)}>
          <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>ACCOUNT</Text>
          <GlassCard style={styles.settingsGroup}>
            <SettingRow icon="person-outline" iconColor={c.primary} label="Edit Profile" value={userName} onPress={() => {}} />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <SettingRow icon="lock-closed-outline" iconColor={c.accent} label="Change Password" onPress={() => {}} />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <SettingRow icon="mail-outline" iconColor={c.accentGreen} label="Email" value={userEmail} />
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(250)}>
          <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>AI CONFIGURATION</Text>
          <GlassCard style={styles.settingsGroup}>
            <SettingRow icon="sparkles-outline" iconColor="#D4A36A" label="Default Model" value="GPT-4" onPress={() => {}} />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <SettingRow icon="language-outline" iconColor={c.accent} label="Language" value="English" onPress={() => {}} />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <SettingRow icon="time-outline" iconColor={c.accentOrange} label="Timezone" value="AST (UTC+3)" />
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(300)}>
          <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>INTEGRATIONS</Text>
          <GlassCard style={styles.settingsGroup}>
            <SettingRow icon="logo-whatsapp" iconColor="#25D366" label="WhatsApp" value="Connected" onPress={() => {}} />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <SettingRow icon="link-outline" iconColor={c.primary} label="Webhook URL" value="Configured" onPress={() => {}} />
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(350)}>
          <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>BILLING</Text>
          <GlassCard style={styles.settingsGroup}>
            <SettingRow icon="card-outline" iconColor={c.accentGreen} label="Plan" value="Pro - $49/mo" onPress={() => {}} />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <SettingRow icon="receipt-outline" iconColor={c.textSecondary} label="Billing History" onPress={() => {}} />
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(400)}>
          <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>DANGER ZONE</Text>
          <GlassCard style={styles.settingsGroup}>
            <SettingRow icon="log-out-outline" iconColor={c.accentOrange} label="Sign Out" onPress={handleLogout} />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <SettingRow icon="trash-outline" iconColor={c.accentRed} label="Delete Account" onPress={handleDeleteAccount} danger />
          </GlassCard>
        </Animated.View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.textTertiary }]}>Hala AI v1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 20 },
  profileCard: { marginBottom: 24 },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  profileAvatar: {
    width: 50, height: 50, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  profileAvatarText: { fontSize: 22, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  planBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  planText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sectionLabel: {
    fontSize: 12, fontFamily: "Inter_600SemiBold",
    marginBottom: 8, marginLeft: 4, letterSpacing: 0.8,
  },
  settingsGroup: { marginBottom: 24, padding: 4 },
  settingRow: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 13, paddingHorizontal: 12, gap: 12,
  },
  settingIcon: {
    width: 34, height: 34, borderRadius: 9,
    alignItems: "center", justifyContent: "center",
  },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  settingValue: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  divider: { height: 1, marginLeft: 58 },
  footer: { alignItems: "center", paddingVertical: 20 },
  footerText: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
