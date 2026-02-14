import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { Agent } from "@/lib/types";

interface AgentCardProps {
  agent: Agent;
  onPress: () => void;
  onToggle: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const AVATAR_COLORS = ["#6C63FF", "#00D4FF", "#FF8C42", "#00E88F", "#FF4757", "#FFD93D"];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function AgentCard({ agent, onPress, onToggle }: AgentCardProps) {
  const c = Colors.dark;
  const scale = useSharedValue(1);
  const avatarColor = getAvatarColor(agent.name);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[styles.card, { backgroundColor: c.glassBg, borderColor: c.glassStroke }, animStyle]}
      onPress={onPress}
      onPressIn={() => { scale.value = withTiming(0.97, { duration: 100 }); }}
      onPressOut={() => { scale.value = withTiming(1, { duration: 150 }); }}
    >
      <View style={styles.topRow}>
        <View style={[styles.avatar, { backgroundColor: avatarColor + "30" }]}>
          <Text style={[styles.avatarText, { color: avatarColor }]}>
            {agent.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Pressable onPress={onToggle} hitSlop={12} style={styles.toggleBtn}>
          <View style={[styles.statusDot, { backgroundColor: agent.status === "active" ? c.statusActive : c.statusInactive }]} />
        </Pressable>
      </View>
      <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>{agent.name}</Text>
      <Text style={[styles.model, { color: c.textSecondary }]}>{agent.model}</Text>
      <View style={styles.bottomRow}>
        <View style={styles.stat}>
          <Ionicons name="chatbubble-outline" size={13} color={c.textTertiary} />
          <Text style={[styles.statText, { color: c.textTertiary }]}>{agent.messageCount.toLocaleString()}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: agent.status === "active" ? c.statusActive + "18" : c.statusInactive + "18" }]}>
          <Text style={[styles.statusText, { color: agent.status === "active" ? c.statusActive : c.statusInactive }]}>
            {agent.status}
          </Text>
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    flex: 1,
    minWidth: 0,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  toggleBtn: {
    padding: 4,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  model: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 12,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "capitalize" as const,
  },
});
