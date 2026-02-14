import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { NativeTabs, Icon, Label } from "expo-router/unstable-native-tabs";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React from "react";
import Colors from "@/constants/colors";
import Sidebar from "@/components/Sidebar";
import { useSidebar } from "@/lib/sidebar-context";

function NativeTabLayout() {
  const { isOpen, close } = useSidebar();
  return (
    <View style={{ flex: 1 }}>
      <NativeTabs>
        <NativeTabs.Trigger name="index">
          <Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
          <Label>Home</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="agents">
          <Icon sf={{ default: "cube", selected: "cube.fill" }} md="smart_toy" />
          <Label>Agents</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="keys">
          <Icon sf={{ default: "key", selected: "key.fill" }} md="vpn_key" />
          <Label>Keys</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
          <Label>Settings</Label>
        </NativeTabs.Trigger>
      </NativeTabs>
      <Sidebar visible={isOpen} onClose={close} />
    </View>
  );
}

function ClassicTabLayout() {
  const c = Colors.dark;
  const safeAreaInsets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const isIOS = Platform.OS === "ios";
  const { isOpen, close } = useSidebar();

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: c.primary,
          tabBarInactiveTintColor: c.tabIconDefault,
          tabBarStyle: {
            position: "absolute",
            backgroundColor: isIOS ? "transparent" : c.tabBar,
            borderTopWidth: isWeb ? 1 : 0,
            borderTopColor: c.border,
            elevation: 0,
            ...(isWeb ? { height: 84 } : {}),
            ...(!isWeb ? { paddingBottom: safeAreaInsets.bottom } : {}),
          },
          tabBarBackground: () =>
            isIOS ? (
              <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
            ) : isWeb ? (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: c.tabBar }]} />
            ) : null,
          tabBarLabelStyle: {
            fontFamily: "Inter_500Medium",
            fontSize: 11,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? "home" : "home-outline"} size={22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="agents"
          options={{
            title: "Agents",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? "cube" : "cube-outline"} size={22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="keys"
          options={{
            title: "Keys",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? "key" : "key-outline"} size={22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Settings",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? "settings" : "settings-outline"} size={22} color={color} />
            ),
          }}
        />
      </Tabs>
      <Sidebar visible={isOpen} onClose={close} />
    </View>
  );
}

export default function TabLayout() {
  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}
