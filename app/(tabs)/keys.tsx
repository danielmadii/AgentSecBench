import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Platform, Pressable, TextInput, Modal, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useData } from "@/lib/data-context";
import GlassCard from "@/components/GlassCard";

const PROVIDERS = [
  { id: "openai" as const, name: "OpenAI", icon: "flash-outline" as const, color: "#00A67E" },
  { id: "anthropic" as const, name: "Anthropic", icon: "sparkles-outline" as const, color: "#D4A36A" },
  { id: "google" as const, name: "Google AI", icon: "logo-google" as const, color: "#4285F4" },
  { id: "custom" as const, name: "Custom", icon: "code-outline" as const, color: "#FF8C42" },
];

export default function ApiKeysScreen() {
  const insets = useSafeAreaInsets();
  const c = Colors.dark;
  const { apiKeys, addApiKey, deleteApiKey, toggleApiKey } = useData();
  const [showModal, setShowModal] = useState(false);
  const [newProvider, setNewProvider] = useState<"openai" | "anthropic" | "google" | "custom">("openai");
  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(new Set());
  const webTop = Platform.OS === "web" ? 67 : 0;

  const toggleReveal = (id: string) => {
    setRevealedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const maskKey = (key: string) => {
    if (key.length <= 10) return "****";
    return key.slice(0, 7) + "..." + key.slice(-4);
  };

  const handleAdd = () => {
    if (!newKey.trim() || !newLabel.trim()) return;
    addApiKey({ provider: newProvider, key: newKey.trim(), label: newLabel.trim(), isActive: true });
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNewKey("");
    setNewLabel("");
    setNewProvider("openai");
    setShowModal(false);
  };

  const handleDelete = (id: string, name: string) => {
    if (Platform.OS === "web") {
      deleteApiKey(id);
      return;
    }
    Alert.alert("Delete Key", `Delete "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteApiKey(id) },
    ]);
  };

  const getProviderInfo = (id: string) => PROVIDERS.find((p) => p.id === id) || PROVIDERS[3];

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={StyleSheet.absoluteFill} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + webTop + 16, paddingBottom: insets.bottom + 100 }]}
      >
        <Animated.View entering={FadeInDown.duration(400).delay(100)}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: c.text }]}>API Keys</Text>
            <Pressable
              style={({ pressed }) => [styles.addBtn, { opacity: pressed ? 0.8 : 1 }]}
              onPress={() => setShowModal(true)}
            >
              <LinearGradient colors={[c.primary, "#5A52E0"]} style={styles.addBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Ionicons name="add" size={20} color="#FFF" />
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>

        <Text style={[styles.count, { color: c.textSecondary }]}>
          {apiKeys.length} key{apiKeys.length !== 1 ? "s" : ""} configured
        </Text>

        {apiKeys.map((key, index) => {
          const provider = getProviderInfo(key.provider);
          return (
            <Animated.View key={key.id} entering={FadeInDown.duration(300).delay(200 + index * 80)}>
              <GlassCard style={styles.keyCard}>
                <View style={styles.keyTop}>
                  <View style={[styles.providerIcon, { backgroundColor: provider.color + "20" }]}>
                    <Ionicons name={provider.icon} size={18} color={provider.color} />
                  </View>
                  <View style={styles.keyInfo}>
                    <Text style={[styles.keyLabel, { color: c.text }]}>{key.label}</Text>
                    <Text style={[styles.keyProvider, { color: c.textSecondary }]}>{provider.name}</Text>
                  </View>
                  <View style={[styles.statusIndicator, { backgroundColor: key.isActive ? c.statusActive : c.statusInactive }]} />
                </View>

                <Pressable
                  style={[styles.keyValue, { backgroundColor: c.inputBg }]}
                  onPress={() => toggleReveal(key.id)}
                >
                  <Text style={[styles.keyText, { color: c.textSecondary, fontFamily: "Inter_400Regular" }]}>
                    {revealedKeys.has(key.id) ? key.key : maskKey(key.key)}
                  </Text>
                  <Ionicons name={revealedKeys.has(key.id) ? "eye-off-outline" : "eye-outline"} size={16} color={c.textTertiary} />
                </Pressable>

                <View style={styles.keyActions}>
                  <Pressable
                    style={[styles.keyAction, { backgroundColor: key.isActive ? c.accentGreen + "15" : c.inputBg }]}
                    onPress={() => {
                      toggleApiKey(key.id);
                      if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Ionicons name={key.isActive ? "checkmark-circle" : "pause-circle"} size={16} color={key.isActive ? c.accentGreen : c.textTertiary} />
                    <Text style={[styles.keyActionText, { color: key.isActive ? c.accentGreen : c.textTertiary }]}>
                      {key.isActive ? "Active" : "Inactive"}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.keyAction, { backgroundColor: c.accentRed + "12" }]}
                    onPress={() => handleDelete(key.id, key.label)}
                  >
                    <Ionicons name="trash-outline" size={16} color={c.accentRed} />
                  </Pressable>
                </View>
              </GlassCard>
            </Animated.View>
          );
        })}

        {apiKeys.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="key-outline" size={48} color={c.textTertiary} />
            <Text style={[styles.emptyTitle, { color: c.textSecondary }]}>No API keys</Text>
            <Text style={[styles.emptyDesc, { color: c.textTertiary }]}>Add your first API key to power your agents</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={showModal} transparent animationType="fade" onRequestClose={() => setShowModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowModal(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: c.surface, borderColor: c.glassStroke }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Add API Key</Text>
              <Pressable onPress={() => setShowModal(false)} hitSlop={12}>
                <Ionicons name="close" size={22} color={c.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: c.textSecondary }]}>Provider</Text>
              <View style={styles.providerGrid}>
                {PROVIDERS.map((p) => (
                  <Pressable
                    key={p.id}
                    style={[styles.providerChip, {
                      backgroundColor: newProvider === p.id ? p.color + "20" : c.inputBg,
                      borderColor: newProvider === p.id ? p.color + "50" : c.border,
                    }]}
                    onPress={() => setNewProvider(p.id)}
                  >
                    <Ionicons name={p.icon} size={16} color={newProvider === p.id ? p.color : c.textSecondary} />
                    <Text style={[styles.providerChipText, { color: newProvider === p.id ? p.color : c.textSecondary }]}>{p.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: c.textSecondary }]}>Label</Text>
              <TextInput
                style={[styles.modalInput, { color: c.text, backgroundColor: c.inputBg, borderColor: c.border }]}
                placeholder="e.g. Production Key"
                placeholderTextColor={c.textTertiary}
                value={newLabel}
                onChangeText={setNewLabel}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: c.textSecondary }]}>API Key</Text>
              <TextInput
                style={[styles.modalInput, { color: c.text, backgroundColor: c.inputBg, borderColor: c.border }]}
                placeholder="sk-..."
                placeholderTextColor={c.textTertiary}
                value={newKey}
                onChangeText={setNewKey}
                secureTextEntry
              />
            </View>

            <Pressable style={({ pressed }) => [styles.createBtn, { opacity: pressed ? 0.85 : 1 }]} onPress={handleAdd}>
              <LinearGradient colors={[c.primary, "#5A52E0"]} style={styles.createBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.createBtnText}>Add Key</Text>
              </LinearGradient>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 8,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  addBtn: { borderRadius: 12, overflow: "hidden" },
  addBtnGradient: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  count: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 16 },
  keyCard: { marginBottom: 12 },
  keyTop: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  providerIcon: {
    width: 38, height: 38, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  keyInfo: { flex: 1 },
  keyLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  keyProvider: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statusIndicator: { width: 8, height: 8, borderRadius: 4 },
  keyValue: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, marginBottom: 12,
  },
  keyText: { fontSize: 13 },
  keyActions: { flexDirection: "row", gap: 8 },
  keyAction: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
  },
  keyActionText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  empty: { alignItems: "center", paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center", padding: 24,
  },
  modalContent: { borderRadius: 20, borderWidth: 1, padding: 24 },
  modalHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 24,
  },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalField: { marginBottom: 18 },
  modalLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 6 },
  modalInput: {
    borderRadius: 12, borderWidth: 1, height: 48,
    paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular",
  },
  providerGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  providerChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1,
  },
  providerChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  createBtn: { borderRadius: 12, overflow: "hidden", marginTop: 6 },
  createBtnGradient: {
    height: 50, alignItems: "center", justifyContent: "center", borderRadius: 12,
  },
  createBtnText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
