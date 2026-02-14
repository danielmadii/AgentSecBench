import React, { ReactNode } from "react";
import { View, StyleSheet, Pressable, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Colors from "@/constants/colors";

interface GlassCardProps {
  children: ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function GlassCard({ children, style, onPress }: GlassCardProps) {
  const scale = useSharedValue(1);
  const c = Colors.dark;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (onPress) scale.value = withTiming(0.97, { duration: 100 });
  };
  const handlePressOut = () => {
    scale.value = withTiming(1, { duration: 150 });
  };

  if (onPress) {
    return (
      <AnimatedPressable
        style={[styles.card, { backgroundColor: c.glassBg, borderColor: c.glassStroke }, style, animStyle]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: c.glassBg, borderColor: c.glassStroke }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    overflow: "hidden",
  },
});
