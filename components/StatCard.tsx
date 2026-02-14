import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  gradientColors: [string, string];
}

export default function StatCard({ title, value, icon, gradientColors }: StatCardProps) {
  const c = Colors.dark;

  return (
    <View style={[styles.container, { borderColor: c.glassStroke }]}>
      <LinearGradient
        colors={[gradientColors[0] + "20", gradientColors[1] + "08"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      />
      <View style={styles.iconRow}>
        <View style={[styles.iconBg, { backgroundColor: gradientColors[0] + "25" }]}>
          <Ionicons name={icon} size={18} color={gradientColors[0]} />
        </View>
      </View>
      <Text style={[styles.value, { color: c.text }]}>{value}</Text>
      <Text style={[styles.title, { color: c.textSecondary }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    overflow: "hidden",
    minWidth: 0,
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
  },
  iconRow: {
    marginBottom: 10,
  },
  iconBg: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    marginBottom: 2,
  },
  title: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
