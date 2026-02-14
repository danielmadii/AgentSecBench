import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Platform, Pressable, TextInput, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useData } from "@/lib/data-context";
import AgentCard from "@/components/AgentCard";

const MODELS = ["gpt-4", "gpt-3.5", "claude-3", "gemini-pro"];

export default function AgentsScreen() {
  const insets = useSafeAreaInsets();
  const c = Colors.dark;
  const { agents, addAgent, toggleAgentStatus } = useData();
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newModel, setNewModel] = useState("gpt-4");
  const [newWhatsapp, setNewWhatsapp] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const webTop = Platform.OS === "web" ? 67 : 0;

  const filteredAgents = agents.filter((a) =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreate = () => {
    if (!newName.trim()) return;
    addAgent({
      name: newName.trim(),
      status: "active",
      model: newModel,
      whatsappNumber: newWhatsapp.trim() || undefined,
    });
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNewName("");
    setNewWhatsapp("");
    setNewModel("gpt-4");
    setShowModal(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={StyleSheet.absoluteFill} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + webTop + 16, paddingBottom: insets.bottom + 100 }]}
      >
        <Animated.View entering={FadeInDown.duration(400).delay(100)}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: c.text }]}>Agents</Text>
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

        <Animated.View entering={FadeInDown.duration(400).delay(150)}>
          <View style={[styles.searchWrapper, { backgroundColor: c.inputBg, borderColor: c.border }]}>
            <Ionicons name="search" size={18} color={c.textTertiary} />
            <TextInput
              style={[styles.searchInput, { color: c.text }]}
              placeholder="Search agents..."
              placeholderTextColor={c.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery("")}>
                <Ionicons name="close-circle" size={18} color={c.textTertiary} />
              </Pressable>
            )}
          </View>
        </Animated.View>

        <Text style={[styles.count, { color: c.textSecondary }]}>
          {filteredAgents.length} agent{filteredAgents.length !== 1 ? "s" : ""}
        </Text>

        <View style={styles.grid}>
          {filteredAgents.map((agent, index) => (
            <Animated.View key={agent.id} entering={FadeInDown.duration(300).delay(200 + index * 80)} style={styles.gridItem}>
              <AgentCard
                agent={agent}
                onPress={() => router.push({ pathname: "/agent/[id]", params: { id: agent.id } })}
                onToggle={() => {
                  toggleAgentStatus(agent.id);
                  if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              />
            </Animated.View>
          ))}
        </View>

        {filteredAgents.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="cube-outline" size={48} color={c.textTertiary} />
            <Text style={[styles.emptyTitle, { color: c.textSecondary }]}>No agents found</Text>
            <Text style={[styles.emptyDesc, { color: c.textTertiary }]}>
              {searchQuery ? "Try a different search term" : "Create your first agent to get started"}
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={showModal} transparent animationType="fade" onRequestClose={() => setShowModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowModal(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: c.surface, borderColor: c.glassStroke }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>New Agent</Text>
              <Pressable onPress={() => setShowModal(false)} hitSlop={12}>
                <Ionicons name="close" size={22} color={c.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: c.textSecondary }]}>Agent Name</Text>
              <TextInput
                style={[styles.modalInput, { color: c.text, backgroundColor: c.inputBg, borderColor: c.border }]}
                placeholder="e.g. Customer Support Bot"
                placeholderTextColor={c.textTertiary}
                value={newName}
                onChangeText={setNewName}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: c.textSecondary }]}>AI Model</Text>
              <View style={styles.modelRow}>
                {MODELS.map((m) => (
                  <Pressable
                    key={m}
                    style={[styles.modelChip, {
                      backgroundColor: newModel === m ? c.primary + "25" : c.inputBg,
                      borderColor: newModel === m ? c.primary : c.border,
                    }]}
                    onPress={() => setNewModel(m)}
                  >
                    <Text style={[styles.modelChipText, { color: newModel === m ? c.primary : c.textSecondary }]}>{m}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: c.textSecondary }]}>WhatsApp Number (optional)</Text>
              <TextInput
                style={[styles.modalInput, { color: c.text, backgroundColor: c.inputBg, borderColor: c.border }]}
                placeholder="+966501234567"
                placeholderTextColor={c.textTertiary}
                value={newWhatsapp}
                onChangeText={setNewWhatsapp}
                keyboardType="phone-pad"
              />
            </View>

            <Pressable
              style={({ pressed }) => [styles.createBtn, { opacity: pressed ? 0.85 : 1 }]}
              onPress={handleCreate}
            >
              <LinearGradient colors={[c.primary, "#5A52E0"]} style={styles.createBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.createBtnText}>Create Agent</Text>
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
    alignItems: "center", marginBottom: 16,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  addBtn: { borderRadius: 12, overflow: "hidden" },
  addBtnGradient: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  searchWrapper: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, height: 44, gap: 10,
    marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  count: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 12 },
  grid: {
    flexDirection: "row", flexWrap: "wrap",
    gap: 12,
  },
  gridItem: { width: "47%", flexGrow: 1, minWidth: 150 },
  empty: { alignItems: "center", paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center", padding: 24,
  },
  modalContent: {
    borderRadius: 20, borderWidth: 1, padding: 24,
  },
  modalHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 24,
  },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalField: { marginBottom: 18 },
  modalLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 6 },
  modalInput: {
    borderRadius: 12, borderWidth: 1,
    height: 48, paddingHorizontal: 14,
    fontSize: 15, fontFamily: "Inter_400Regular",
  },
  modelRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  modelChip: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10, borderWidth: 1,
  },
  modelChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  createBtn: { borderRadius: 12, overflow: "hidden", marginTop: 6 },
  createBtnGradient: {
    height: 50, alignItems: "center", justifyContent: "center", borderRadius: 12,
  },
  createBtnText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
