import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onMenuPress: () => void;
  rightAction?: React.ReactNode;
}

export default function ScreenHeader({ title, subtitle, onMenuPress, rightAction }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const c = Colors.dark;
  const webTop = Platform.OS === "web" ? 67 : 0;

  return (
    <View style={[styles.header, { paddingTop: insets.top + webTop + 12 }]}>
      <View style={styles.leftSection}>
        <Pressable
          onPress={onMenuPress}
          hitSlop={12}
          style={({ pressed }) => [styles.menuBtn, { backgroundColor: c.inputBg, opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="menu" size={20} color={c.textSecondary} />
        </Pressable>
        <View>
          {subtitle && <Text style={[styles.subtitle, { color: c.textSecondary }]}>{subtitle}</Text>}
          <Text style={[styles.title, { color: c.text }]}>{title}</Text>
        </View>
      </View>
      {rightAction && <View>{rightAction}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  title: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
});
