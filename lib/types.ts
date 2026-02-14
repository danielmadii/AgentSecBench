export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Agent {
  id: string;
  name: string;
  avatar?: string;
  status: "active" | "inactive";
  whatsappNumber?: string;
  model: string;
  messageCount: number;
  createdAt: string;
}

export interface AgentPrompt {
  id: string;
  agentId: string;
  fileType: "SOUL" | "USER" | "TOOLS";
  content: string;
  updatedAt: string;
}

export interface ApiKey {
  id: string;
  provider: "openai" | "anthropic" | "google" | "custom";
  key: string;
  label: string;
  isActive: boolean;
  createdAt: string;
}

export interface Activity {
  id: string;
  type: "agent_created" | "agent_updated" | "key_added" | "prompt_saved" | "agent_toggled";
  description: string;
  timestamp: string;
}

export interface DashboardStats {
  totalAgents: number;
  activeAgents: number;
  totalMessages: number;
  apiUsage: number;
}
