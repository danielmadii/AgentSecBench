import React from "react";
import { View, Text, StyleSheet, ScrollView, Platform, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useData } from "@/lib/data-context";
import StatCard from "@/components/StatCard";
import GlassCard from "@/components/GlassCard";

const ACTIVITY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  agent_created: "add-circle-outline",
  agent_updated: "create-outline",
  key_added: "key-outline",
  prompt_saved: "document-text-outline",
  agent_toggled: "power-outline",
};

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const c = Colors.dark;
  const { stats, activities, agents } = useData();
  const webTop = Platform.OS === "web" ? 67 : 0;

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / 86400000);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <LinearGradient
        colors={[c.gradient.start, c.gradient.end]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + webTop + 16, paddingBottom: insets.bottom + 100 }]}
      >
        <Animated.View entering={FadeInDown.duration(400).delay(100)}>
          <View style={styles.header}>
            <View>
              <Text style={[styles.greeting, { color: c.textSecondary }]}>Welcome back</Text>
              <Text style={[styles.title, { color: c.text }]}>Dashboard</Text>
            </View>
            <Pressable style={[styles.notifBtn, { backgroundColor: c.inputBg }]}>
              <Ionicons name="notifications-outline" size={20} color={c.textSecondary} />
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(200)} style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard title="Total Agents" value={stats.totalAgents} icon="cube-outline" gradientColors={["#6C63FF", "#8B83FF"]} />
            <View style={{ width: 12 }} />
            <StatCard title="Active" value={stats.activeAgents} icon="flash-outline" gradientColors={["#00E88F", "#00C97A"]} />
          </View>
          <View style={styles.statsRow}>
            <StatCard title="Messages" value={stats.totalMessages.toLocaleString()} icon="chatbubbles-outline" gradientColors={["#00D4FF", "#00B4D8"]} />
            <View style={{ width: 12 }} />
            <StatCard title="API Calls" value={stats.apiUsage.toLocaleString()} icon="analytics-outline" gradientColors={["#FF8C42", "#FF6B2B"]} />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(300)}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Quick Actions</Text>
          </View>
          <View style={styles.actionsRow}>
            <Pressable
              style={({ pressed }) => [styles.actionBtn, { backgroundColor: c.primary + "18", opacity: pressed ? 0.7 : 1 }]}
              onPress={() => router.push("/(tabs)/agents")}
            >
              <View style={[styles.actionIcon, { backgroundColor: c.primary + "30" }]}>
                <Ionicons name="add" size={20} color={c.primary} />
              </View>
              <Text style={[styles.actionText, { color: c.text }]}>New Agent</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.actionBtn, { backgroundColor: c.accent + "18", opacity: pressed ? 0.7 : 1 }]}
              onPress={() => router.push("/(tabs)/keys")}
            >
              <View style={[styles.actionIcon, { backgroundColor: c.accent + "30" }]}>
                <Ionicons name="key" size={20} color={c.accent} />
              </View>
              <Text style={[styles.actionText, { color: c.text }]}>API Keys</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.actionBtn, { backgroundColor: c.accentGreen + "18", opacity: pressed ? 0.7 : 1 }]}
              onPress={() => router.push("/(tabs)/settings")}
            >
              <View style={[styles.actionIcon, { backgroundColor: c.accentGreen + "30" }]}>
                <Ionicons name="settings" size={20} color={c.accentGreen} />
              </View>
              <Text style={[styles.actionText, { color: c.text }]}>Settings</Text>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(350)}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Active Agents</Text>
            <Pressable onPress={() => router.push("/(tabs)/agents")}>
              <Text style={[styles.seeAll, { color: c.primary }]}>See All</Text>
            </Pressable>
          </View>
          {agents.filter(a => a.status === "active").slice(0, 3).map((agent) => (
            <GlassCard
              key={agent.id}
              style={styles.agentRow}
              onPress={() => router.push({ pathname: "/agent/[id]", params: { id: agent.id } })}
            >
              <View style={styles.agentRowInner}>
                <View style={[styles.miniAvatar, { backgroundColor: c.primary + "30" }]}>
                  <Text style={[styles.miniAvatarText, { color: c.primary }]}>{agent.name.charAt(0)}</Text>
                </View>
                <View style={styles.agentRowInfo}>
                  <Text style={[styles.agentRowName, { color: c.text }]} numberOfLines={1}>{agent.name}</Text>
                  <Text style={[styles.agentRowModel, { color: c.textSecondary }]}>{agent.model} - {agent.messageCount} msgs</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.textTertiary} />
              </View>
            </GlassCard>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(400)}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Recent Activity</Text>
          </View>
          {activities.slice(0, 5).map((act, index) => (
            <View key={act.id} style={[styles.activityItem, index < 4 && { borderBottomWidth: 1, borderBottomColor: c.border }]}>
              <View style={[styles.activityIcon, { backgroundColor: c.primary + "15" }]}>
                <Ionicons name={ACTIVITY_ICONS[act.type] || "ellipse-outline"} size={16} color={c.primary} />
              </View>
              <View style={styles.activityInfo}>
                <Text style={[styles.activityDesc, { color: c.text }]}>{act.description}</Text>
                <Text style={[styles.activityTime, { color: c.textTertiary }]}>{formatTime(act.timestamp)}</Text>
              </View>
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  greeting: { fontSize: 14, fontFamily: "Inter_400Regular" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  notifBtn: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  statsGrid: { gap: 12, marginBottom: 28 },
  statsRow: { flexDirection: "row" },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  seeAll: { fontSize: 14, fontFamily: "Inter_500Medium" },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 28,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    gap: 8,
  },
  actionIcon: {
    width: 38, height: 38, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  actionText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  agentRow: { marginBottom: 10 },
  agentRowInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  miniAvatar: {
    width: 38, height: 38, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  miniAvatarText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  agentRowInfo: { flex: 1 },
  agentRowName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  agentRowModel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  activityItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  activityIcon: {
    width: 34, height: 34, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  activityInfo: { flex: 1 },
  activityDesc: { fontSize: 14, fontFamily: "Inter_500Medium" },
  activityTime: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
});
