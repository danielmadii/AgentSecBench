import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Platform, Pressable, TextInput, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useData } from "@/lib/data-context";
import GlassCard from "@/components/GlassCard";

type TabType = "SOUL" | "USER" | "TOOLS";

const TABS: { key: TabType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "SOUL", label: "SOUL.md", icon: "heart-outline" },
  { key: "USER", label: "USER.md", icon: "person-outline" },
  { key: "TOOLS", label: "TOOLS.md", icon: "construct-outline" },
];

export default function AgentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const c = Colors.dark;
  const { agents, getAgentPrompts, savePrompt, toggleAgentStatus, deleteAgent, updateAgent } = useData();
  const agent = agents.find((a) => a.id === id);
  const agentPrompts = useMemo(() => (id ? getAgentPrompts(id) : []), [id, getAgentPrompts]);

  const [activeTab, setActiveTab] = useState<TabType>("SOUL");
  const [showPreview, setShowPreview] = useState(false);
  const [editedContent, setEditedContent] = useState<Record<TabType, string>>({
    SOUL: agentPrompts.find((p) => p.fileType === "SOUL")?.content || "",
    USER: agentPrompts.find((p) => p.fileType === "USER")?.content || "",
    TOOLS: agentPrompts.find((p) => p.fileType === "TOOLS")?.content || "",
  });
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState(agent?.name || "");

  const webTop = Platform.OS === "web" ? 67 : 0;

  if (!agent) {
    return (
      <View style={[styles.container, { backgroundColor: c.background, justifyContent: "center", alignItems: "center" }]}>
        <Text style={[styles.errorText, { color: c.textSecondary }]}>Agent not found</Text>
        <Pressable onPress={() => router.back()} style={styles.backLink}>
          <Text style={{ color: c.primary, fontFamily: "Inter_500Medium" }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const handleSave = () => {
    if (!id) return;
    savePrompt(id, activeTab, editedContent[activeTab]);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSaveAll = () => {
    if (!id) return;
    (["SOUL", "USER", "TOOLS"] as TabType[]).forEach((ft) => {
      savePrompt(id, ft, editedContent[ft]);
    });
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleReset = () => {
    const original = agentPrompts.find((p) => p.fileType === activeTab)?.content || "";
    setEditedContent((prev) => ({ ...prev, [activeTab]: original }));
  };

  const handleDelete = () => {
    if (Platform.OS === "web") {
      deleteAgent(agent.id);
      router.back();
      return;
    }
    Alert.alert("Delete Agent", `Delete "${agent.name}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => { deleteAgent(agent.id); router.back(); } },
    ]);
  };

  const handleSaveName = () => {
    if (tempName.trim() && id) {
      updateAgent(id, { name: tempName.trim() });
    }
    setEditingName(false);
  };

  const combinedPreview = `${editedContent.SOUL}\n\n---\n\n${editedContent.USER}\n\n---\n\n${editedContent.TOOLS}`;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={StyleSheet.absoluteFill} />

      <View style={[styles.topBar, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={c.text} />
        </Pressable>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => { toggleAgentStatus(agent.id); if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            style={[styles.topAction, { backgroundColor: agent.status === "active" ? c.statusActive + "18" : c.statusInactive + "18" }]}
          >
            <View style={[styles.statusDotSmall, { backgroundColor: agent.status === "active" ? c.statusActive : c.statusInactive }]} />
            <Text style={{ color: agent.status === "active" ? c.statusActive : c.statusInactive, fontSize: 12, fontFamily: "Inter_600SemiBold" as const }}>
              {agent.status}
            </Text>
          </Pressable>
          <Pressable onPress={handleDelete} style={[styles.topAction, { backgroundColor: c.accentRed + "15" }]}>
            <Ionicons name="trash-outline" size={16} color={c.accentRed} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
      >
        <Animated.View entering={FadeInDown.duration(400).delay(100)}>
          <View style={styles.agentHeader}>
            <View style={[styles.avatar, { backgroundColor: c.primary + "30" }]}>
              <Text style={[styles.avatarText, { color: c.primary }]}>{agent.name.charAt(0)}</Text>
            </View>
            <View style={styles.agentMeta}>
              {editingName ? (
                <View style={styles.nameEditRow}>
                  <TextInput
                    style={[styles.nameInput, { color: c.text, borderColor: c.primary }]}
                    value={tempName}
                    onChangeText={setTempName}
                    autoFocus
                    onBlur={handleSaveName}
                    onSubmitEditing={handleSaveName}
                  />
                </View>
              ) : (
                <Pressable onPress={() => { setTempName(agent.name); setEditingName(true); }}>
                  <Text style={[styles.agentName, { color: c.text }]}>{agent.name}</Text>
                </Pressable>
              )}
              <Text style={[styles.agentModel, { color: c.textSecondary }]}>
                {agent.model} {agent.whatsappNumber ? `| ${agent.whatsappNumber}` : ""}
              </Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(150)}>
          <View style={styles.tabBar}>
            {TABS.map((tab) => (
              <Pressable
                key={tab.key}
                style={[styles.tab, activeTab === tab.key && { backgroundColor: c.primary + "20", borderColor: c.primary + "40" }]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Ionicons name={tab.icon} size={15} color={activeTab === tab.key ? c.primary : c.textTertiary} />
                <Text style={[styles.tabText, { color: activeTab === tab.key ? c.primary : c.textTertiary }]}>{tab.label}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeIn.duration(300)}>
          <GlassCard style={styles.editorCard}>
            <View style={styles.editorHeader}>
              <View style={styles.editorTitleRow}>
                <Ionicons name="document-text-outline" size={16} color={c.primary} />
                <Text style={[styles.editorTitle, { color: c.text }]}>{activeTab}.md</Text>
              </View>
              <View style={styles.editorActions}>
                <Pressable onPress={() => setShowPreview(!showPreview)} style={[styles.previewBtn, { backgroundColor: showPreview ? c.accent + "20" : c.inputBg }]}>
                  <Ionicons name={showPreview ? "code-outline" : "eye-outline"} size={14} color={showPreview ? c.accent : c.textTertiary} />
                </Pressable>
              </View>
            </View>

            {showPreview ? (
              <ScrollView style={[styles.previewArea, { backgroundColor: c.inputBg }]} nestedScrollEnabled>
                <Text style={[styles.previewText, { color: c.textSecondary }]}>{editedContent[activeTab]}</Text>
              </ScrollView>
            ) : (
              <TextInput
                style={[styles.editor, { color: c.text, backgroundColor: c.inputBg, borderColor: c.border }]}
                multiline
                value={editedContent[activeTab]}
                onChangeText={(text) => setEditedContent((prev) => ({ ...prev, [activeTab]: text }))}
                placeholder={`Write ${activeTab}.md content here...`}
                placeholderTextColor={c.textTertiary}
                textAlignVertical="top"
              />
            )}

            <View style={styles.editorFooter}>
              <Pressable onPress={handleReset} style={[styles.footerBtn, { backgroundColor: c.inputBg }]}>
                <Ionicons name="refresh-outline" size={16} color={c.textSecondary} />
                <Text style={[styles.footerBtnText, { color: c.textSecondary }]}>Reset</Text>
              </Pressable>
              <Pressable onPress={handleSave} style={[styles.footerBtn, { backgroundColor: c.primary + "20" }]}>
                <Ionicons name="checkmark" size={16} color={c.primary} />
                <Text style={[styles.footerBtnText, { color: c.primary }]}>Save</Text>
              </Pressable>
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(250)}>
          <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>COMBINED PREVIEW</Text>
          <GlassCard style={styles.previewCard}>
            <ScrollView style={styles.combinedPreview} nestedScrollEnabled>
              <Text style={[styles.combinedText, { color: c.textSecondary }]}>{combinedPreview}</Text>
            </ScrollView>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(300)}>
          <Pressable
            style={({ pressed }) => [styles.saveAllBtn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={handleSaveAll}
          >
            <LinearGradient colors={[c.primary, "#5A52E0"]} style={styles.saveAllGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Ionicons name="cloud-upload-outline" size={18} color="#FFF" />
              <Text style={styles.saveAllText}>Save All Prompts</Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(350)}>
          <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>AGENT INFO</Text>
          <GlassCard>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: c.textSecondary }]}>Messages</Text>
              <Text style={[styles.infoValue, { color: c.text }]}>{agent.messageCount.toLocaleString()}</Text>
            </View>
            <View style={[styles.infoDivider, { backgroundColor: c.border }]} />
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: c.textSecondary }]}>Model</Text>
              <Text style={[styles.infoValue, { color: c.text }]}>{agent.model}</Text>
            </View>
            <View style={[styles.infoDivider, { backgroundColor: c.border }]} />
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: c.textSecondary }]}>Created</Text>
              <Text style={[styles.infoValue, { color: c.text }]}>{new Date(agent.createdAt).toLocaleDateString()}</Text>
            </View>
            {agent.whatsappNumber && (
              <>
                <View style={[styles.infoDivider, { backgroundColor: c.border }]} />
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: c.textSecondary }]}>WhatsApp</Text>
                  <Text style={[styles.infoValue, { color: c.text }]}>{agent.whatsappNumber}</Text>
                </View>
              </>
            )}
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", paddingHorizontal: 16, paddingBottom: 8,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  topActions: { flexDirection: "row", gap: 8 },
  topAction: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
  },
  statusDotSmall: { width: 6, height: 6, borderRadius: 3 },
  scroll: { paddingHorizontal: 20 },
  agentHeader: {
    flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 24, marginTop: 8,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontSize: 24, fontFamily: "Inter_700Bold" },
  agentMeta: { flex: 1 },
  agentName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  agentModel: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  nameEditRow: { flexDirection: "row", alignItems: "center" },
  nameInput: {
    fontSize: 20, fontFamily: "Inter_700Bold",
    borderBottomWidth: 2, paddingBottom: 2, flex: 1,
  },
  tabBar: { flexDirection: "row", gap: 8, marginBottom: 16 },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 10, borderRadius: 12, borderWidth: 1,
    borderColor: "transparent",
  },
  tabText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  editorCard: { marginBottom: 20 },
  editorHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 12,
  },
  editorTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  editorTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  editorActions: { flexDirection: "row", gap: 6 },
  previewBtn: {
    width: 32, height: 32, borderRadius: 8,
    alignItems: "center", justifyContent: "center",
  },
  editor: {
    minHeight: 200, maxHeight: 300, borderRadius: 12, borderWidth: 1,
    padding: 14, fontSize: 14, fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  previewArea: {
    minHeight: 200, maxHeight: 300, borderRadius: 12, padding: 14,
  },
  previewText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  editorFooter: {
    flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 12,
  },
  footerBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
  },
  footerBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sectionLabel: {
    fontSize: 12, fontFamily: "Inter_600SemiBold",
    marginBottom: 8, marginLeft: 4, letterSpacing: 0.8,
  },
  previewCard: { marginBottom: 20 },
  combinedPreview: { maxHeight: 200 },
  combinedText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  saveAllBtn: { borderRadius: 12, overflow: "hidden", marginBottom: 24 },
  saveAllGradient: {
    height: 50, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, borderRadius: 12,
  },
  saveAllText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  infoRow: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", paddingVertical: 12,
  },
  infoLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  infoValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  infoDivider: { height: 1 },
  errorText: { fontSize: 16, fontFamily: "Inter_500Medium", marginBottom: 12 },
  backLink: { paddingVertical: 8 },
});
