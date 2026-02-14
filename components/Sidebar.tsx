import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, FadeIn } from "react-native-reanimated";
import { router, usePathname } from "expo-router";
import Colors from "@/constants/colors";
import { useData } from "@/lib/data-context";

interface SidebarProps {
  visible: boolean;
  onClose: () => void;
}

interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconFocused: keyof typeof Ionicons.glyphMap;
  label: string;
  route: string;
  active: boolean;
  onPress: () => void;
}

function MenuItem({ icon, iconFocused, label, active, onPress }: MenuItemProps) {
  const c = Colors.dark;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.menuItem,
        active && { backgroundColor: c.primary + "18" },
        pressed && { opacity: 0.7 },
      ]}
      onPress={onPress}
    >
      <Ionicons name={active ? iconFocused : icon} size={20} color={active ? c.primary : c.textSecondary} />
      <Text style={[styles.menuLabel, { color: active ? c.primary : c.text }]}>{label}</Text>
    </Pressable>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function Sidebar({ visible, onClose }: SidebarProps) {
  const insets = useSafeAreaInsets();
  const c = Colors.dark;
  const pathname = usePathname();
  const { agents, logout } = useData();
  const [agentsExpanded, setAgentsExpanded] = useState(true);
  const webTop = Platform.OS === "web" ? 67 : 0;

  const overlayOpacity = useSharedValue(visible ? 1 : 0);
  const slideX = useSharedValue(visible ? 0 : -280);

  React.useEffect(() => {
    overlayOpacity.value = withTiming(visible ? 1 : 0, { duration: 200 });
    slideX.value = withTiming(visible ? 0 : -280, { duration: 250 });
  }, [visible]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    pointerEvents: visible ? "auto" as const : "none" as const,
  }));

  const drawerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideX.value }],
  }));

  const navigate = (route: string) => {
    onClose();
    setTimeout(() => {
      router.push(route as any);
    }, 100);
  };

  if (!visible) return null;

  return (
    <View style={styles.wrapper}>
      <AnimatedPressable style={[styles.overlay, overlayStyle]} onPress={onClose} />
      <Animated.View style={[styles.drawer, { backgroundColor: c.surface }, drawerStyle]}>
        <View style={[styles.drawerHeader, { paddingTop: insets.top + webTop + 16 }]}>
          <LinearGradient
            colors={[c.primary, c.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoIcon}
          >
            <Ionicons name="sparkles" size={18} color="#FFF" />
          </LinearGradient>
          <View>
            <Text style={[styles.brandName, { color: c.text }]}>Hala AI</Text>
            <Text style={[styles.brandSub, { color: c.textTertiary }]}>Management</Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: c.border }]} />

        <ScrollView
          style={styles.menuScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        >
          <Text style={[styles.sectionLabel, { color: c.textTertiary }]}>MAIN</Text>

          <MenuItem
            icon="home-outline"
            iconFocused="home"
            label="Dashboard"
            route="/(tabs)"
            active={pathname === "/" || pathname === "/(tabs)"}
            onPress={() => navigate("/(tabs)")}
          />
          <MenuItem
            icon="key-outline"
            iconFocused="key"
            label="API Keys"
            route="/(tabs)/keys"
            active={pathname === "/keys"}
            onPress={() => navigate("/(tabs)/keys")}
          />
          <MenuItem
            icon="settings-outline"
            iconFocused="settings"
            label="Settings"
            route="/(tabs)/settings"
            active={pathname === "/settings"}
            onPress={() => navigate("/(tabs)/settings")}
          />

          <View style={[styles.divider, { backgroundColor: c.border, marginVertical: 12 }]} />

          <Pressable
            style={styles.sectionHeaderBtn}
            onPress={() => setAgentsExpanded(!agentsExpanded)}
          >
            <Text style={[styles.sectionLabel, { color: c.textTertiary, marginBottom: 0 }]}>AGENTS</Text>
            <Ionicons
              name={agentsExpanded ? "chevron-down" : "chevron-forward"}
              size={14}
              color={c.textTertiary}
            />
          </Pressable>

          {agentsExpanded && (
            <Animated.View entering={FadeIn.duration(200)}>
              <MenuItem
                icon="cube-outline"
                iconFocused="cube"
                label="All Agents"
                route="/(tabs)/agents"
                active={pathname === "/agents"}
                onPress={() => navigate("/(tabs)/agents")}
              />
              {agents.map((agent) => (
                <Pressable
                  key={agent.id}
                  style={({ pressed }) => [
                    styles.agentSubItem,
                    pathname === `/agent/${agent.id}` && { backgroundColor: c.primary + "12" },
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => navigate(`/agent/${agent.id}`)}
                >
                  <View style={[styles.agentDot, { backgroundColor: agent.status === "active" ? c.statusActive : c.statusInactive }]} />
                  <Text
                    style={[styles.agentSubLabel, { color: pathname === `/agent/${agent.id}` ? c.primary : c.textSecondary }]}
                    numberOfLines={1}
                  >
                    {agent.name}
                  </Text>
                </Pressable>
              ))}
            </Animated.View>
          )}

          <View style={[styles.divider, { backgroundColor: c.border, marginVertical: 12 }]} />

          <Pressable
            style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.7 }]}
            onPress={() => {
              onClose();
              logout();
            }}
          >
            <Ionicons name="log-out-outline" size={20} color={c.accentRed} />
            <Text style={[styles.menuLabel, { color: c.accentRed }]}>Sign Out</Text>
          </Pressable>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 270,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 20,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  logoIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  brandSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
  },
  menuScroll: {
    flex: 1,
    paddingTop: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginBottom: 6,
    paddingHorizontal: 20,
  },
  sectionHeaderBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 6,
    marginBottom: 4,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginHorizontal: 10,
    marginBottom: 2,
  },
  menuLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  agentSubItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    paddingLeft: 52,
    paddingRight: 20,
    borderRadius: 8,
    marginHorizontal: 10,
    marginBottom: 1,
  },
  agentDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  agentSubLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
});
