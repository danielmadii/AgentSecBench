import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Agent, AgentPrompt, ApiKey, Activity, DashboardStats } from "./types";
import { seedAgents, seedPrompts, seedApiKeys, seedActivities } from "./seed-data";

interface DataContextValue {
  agents: Agent[];
  prompts: AgentPrompt[];
  apiKeys: ApiKey[];
  activities: Activity[];
  stats: DashboardStats;
  isLoading: boolean;
  isLoggedIn: boolean;
  userName: string;
  userEmail: string;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  addAgent: (agent: Omit<Agent, "id" | "createdAt" | "messageCount">) => void;
  updateAgent: (id: string, updates: Partial<Agent>) => void;
  deleteAgent: (id: string) => void;
  toggleAgentStatus: (id: string) => void;
  getAgentPrompts: (agentId: string) => AgentPrompt[];
  savePrompt: (agentId: string, fileType: "SOUL" | "USER" | "TOOLS", content: string) => void;
  addApiKey: (key: Omit<ApiKey, "id" | "createdAt">) => void;
  deleteApiKey: (id: string) => void;
  toggleApiKey: (id: string) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

const STORAGE_KEYS = {
  agents: "@hala_agents",
  prompts: "@hala_prompts",
  apiKeys: "@hala_apikeys",
  activities: "@hala_activities",
  isLoggedIn: "@hala_logged_in",
  seeded: "@hala_seeded",
};

export function DataProvider({ children }: { children: ReactNode }) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [prompts, setPrompts] = useState<AgentPrompt[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("Admin");
  const [userEmail, setUserEmail] = useState("admin@hala.ai");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const seeded = await AsyncStorage.getItem(STORAGE_KEYS.seeded);
      if (!seeded) {
        await AsyncStorage.setItem(STORAGE_KEYS.agents, JSON.stringify(seedAgents));
        await AsyncStorage.setItem(STORAGE_KEYS.prompts, JSON.stringify(seedPrompts));
        await AsyncStorage.setItem(STORAGE_KEYS.apiKeys, JSON.stringify(seedApiKeys));
        await AsyncStorage.setItem(STORAGE_KEYS.activities, JSON.stringify(seedActivities));
        await AsyncStorage.setItem(STORAGE_KEYS.seeded, "true");
        setAgents(seedAgents);
        setPrompts(seedPrompts);
        setApiKeys(seedApiKeys);
        setActivities(seedActivities);
      } else {
        const [a, p, k, act] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.agents),
          AsyncStorage.getItem(STORAGE_KEYS.prompts),
          AsyncStorage.getItem(STORAGE_KEYS.apiKeys),
          AsyncStorage.getItem(STORAGE_KEYS.activities),
        ]);
        setAgents(a ? JSON.parse(a) : []);
        setPrompts(p ? JSON.parse(p) : []);
        setApiKeys(k ? JSON.parse(k) : []);
        setActivities(act ? JSON.parse(act) : []);
      }
      const loggedIn = await AsyncStorage.getItem(STORAGE_KEYS.isLoggedIn);
      setIsLoggedIn(loggedIn === "true");
    } catch (e) {
      console.error("Failed to load data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const persist = async (key: string, data: unknown) => {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  };

  const addActivity = useCallback((type: Activity["type"], description: string) => {
    const newAct: Activity = {
      id: "act_" + Date.now().toString(),
      type,
      description,
      timestamp: new Date().toISOString(),
    };
    setActivities((prev) => {
      const updated = [newAct, ...prev].slice(0, 50);
      persist(STORAGE_KEYS.activities, updated);
      return updated;
    });
  }, []);

  const login = useCallback(async (_email: string, _password: string): Promise<boolean> => {
    await AsyncStorage.setItem(STORAGE_KEYS.isLoggedIn, "true");
    setIsLoggedIn(true);
    return true;
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.isLoggedIn, "false");
    setIsLoggedIn(false);
  }, []);

  const addAgent = useCallback((agentData: Omit<Agent, "id" | "createdAt" | "messageCount">) => {
    const newAgent: Agent = {
      ...agentData,
      id: "agent_" + Date.now().toString(),
      messageCount: 0,
      createdAt: new Date().toISOString(),
    };
    setAgents((prev) => {
      const updated = [...prev, newAgent];
      persist(STORAGE_KEYS.agents, updated);
      return updated;
    });
    const defaultPrompts: AgentPrompt[] = [
      { id: "p_" + Date.now() + "_soul", agentId: newAgent.id, fileType: "SOUL", content: `# ${newAgent.name} - Soul\n\nDefine the personality, tone, and boundaries for this agent.`, updatedAt: new Date().toISOString() },
      { id: "p_" + Date.now() + "_user", agentId: newAgent.id, fileType: "USER", content: `# ${newAgent.name} - User Info\n\nAdd business information, FAQ, and pricing here.`, updatedAt: new Date().toISOString() },
      { id: "p_" + Date.now() + "_tools", agentId: newAgent.id, fileType: "TOOLS", content: `# ${newAgent.name} - Tools\n\nDefine the capabilities and constraints for this agent.`, updatedAt: new Date().toISOString() },
    ];
    setPrompts((prev) => {
      const updated = [...prev, ...defaultPrompts];
      persist(STORAGE_KEYS.prompts, updated);
      return updated;
    });
    addActivity("agent_created", `${newAgent.name} was created`);
  }, [addActivity]);

  const updateAgent = useCallback((id: string, updates: Partial<Agent>) => {
    setAgents((prev) => {
      const updated = prev.map((a) => (a.id === id ? { ...a, ...updates } : a));
      persist(STORAGE_KEYS.agents, updated);
      return updated;
    });
    const agent = agents.find((a) => a.id === id);
    if (agent) addActivity("agent_updated", `${updates.name || agent.name} was updated`);
  }, [agents, addActivity]);

  const deleteAgent = useCallback((id: string) => {
    const agent = agents.find((a) => a.id === id);
    setAgents((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      persist(STORAGE_KEYS.agents, updated);
      return updated;
    });
    setPrompts((prev) => {
      const updated = prev.filter((p) => p.agentId !== id);
      persist(STORAGE_KEYS.prompts, updated);
      return updated;
    });
    if (agent) addActivity("agent_updated", `${agent.name} was deleted`);
  }, [agents, addActivity]);

  const toggleAgentStatus = useCallback((id: string) => {
    setAgents((prev) => {
      const updated = prev.map((a) =>
        a.id === id ? { ...a, status: a.status === "active" ? "inactive" as const : "active" as const } : a
      );
      persist(STORAGE_KEYS.agents, updated);
      const agent = updated.find((a) => a.id === id);
      if (agent) addActivity("agent_toggled", `${agent.name} was ${agent.status === "active" ? "activated" : "deactivated"}`);
      return updated;
    });
  }, [addActivity]);

  const getAgentPrompts = useCallback((agentId: string) => {
    return prompts.filter((p) => p.agentId === agentId);
  }, [prompts]);

  const savePrompt = useCallback((agentId: string, fileType: "SOUL" | "USER" | "TOOLS", content: string) => {
    setPrompts((prev) => {
      const idx = prev.findIndex((p) => p.agentId === agentId && p.fileType === fileType);
      let updated;
      if (idx >= 0) {
        updated = [...prev];
        updated[idx] = { ...updated[idx], content, updatedAt: new Date().toISOString() };
      } else {
        const newPrompt: AgentPrompt = {
          id: "p_" + Date.now(),
          agentId,
          fileType,
          content,
          updatedAt: new Date().toISOString(),
        };
        updated = [...prev, newPrompt];
      }
      persist(STORAGE_KEYS.prompts, updated);
      return updated;
    });
    addActivity("prompt_saved", `Prompt ${fileType}.md was saved`);
  }, [addActivity]);

  const addApiKey = useCallback((keyData: Omit<ApiKey, "id" | "createdAt">) => {
    const newKey: ApiKey = {
      ...keyData,
      id: "key_" + Date.now().toString(),
      createdAt: new Date().toISOString(),
    };
    setApiKeys((prev) => {
      const updated = [...prev, newKey];
      persist(STORAGE_KEYS.apiKeys, updated);
      return updated;
    });
    addActivity("key_added", `${keyData.provider} API key added`);
  }, [addActivity]);

  const deleteApiKey = useCallback((id: string) => {
    setApiKeys((prev) => {
      const updated = prev.filter((k) => k.id !== id);
      persist(STORAGE_KEYS.apiKeys, updated);
      return updated;
    });
  }, []);

  const toggleApiKey = useCallback((id: string) => {
    setApiKeys((prev) => {
      const updated = prev.map((k) =>
        k.id === id ? { ...k, isActive: !k.isActive } : k
      );
      persist(STORAGE_KEYS.apiKeys, updated);
      return updated;
    });
  }, []);

  const stats = useMemo<DashboardStats>(() => ({
    totalAgents: agents.length,
    activeAgents: agents.filter((a) => a.status === "active").length,
    totalMessages: agents.reduce((sum, a) => sum + a.messageCount, 0),
    apiUsage: Math.round(agents.reduce((sum, a) => sum + a.messageCount, 0) * 0.73),
  }), [agents]);

  const value = useMemo<DataContextValue>(
    () => ({
      agents, prompts, apiKeys, activities, stats, isLoading, isLoggedIn, userName, userEmail,
      login, logout, addAgent, updateAgent, deleteAgent, toggleAgentStatus,
      getAgentPrompts, savePrompt, addApiKey, deleteApiKey, toggleApiKey,
    }),
    [agents, prompts, apiKeys, activities, stats, isLoading, isLoggedIn, userName, userEmail,
     login, logout, addAgent, updateAgent, deleteAgent, toggleAgentStatus,
     getAgentPrompts, savePrompt, addApiKey, deleteApiKey, toggleApiKey]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
