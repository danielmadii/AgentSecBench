import { Agent, AgentPrompt, ApiKey, Activity } from "./types";

export const seedAgents: Agent[] = [
  {
    id: "agent_1",
    name: "Customer Support Bot",
    status: "active",
    whatsappNumber: "+966501234567",
    model: "gpt-4",
    messageCount: 1247,
    createdAt: "2025-12-01T10:00:00Z",
  },
  {
    id: "agent_2",
    name: "Sales Assistant",
    status: "active",
    whatsappNumber: "+966507654321",
    model: "claude-3",
    messageCount: 893,
    createdAt: "2025-12-15T14:00:00Z",
  },
  {
    id: "agent_3",
    name: "Booking Manager",
    status: "inactive",
    model: "gpt-4",
    messageCount: 342,
    createdAt: "2026-01-05T09:00:00Z",
  },
];

export const seedPrompts: AgentPrompt[] = [
  {
    id: "prompt_1",
    agentId: "agent_1",
    fileType: "SOUL",
    content: `# Customer Support Bot - Soul\n\n## Personality\nYou are a friendly, professional customer support agent. You speak clearly and concisely.\n\n## Tone\n- Warm and empathetic\n- Professional but approachable\n- Patient with frustrated customers\n\n## Boundaries\n- Never share internal company information\n- Always escalate billing issues to human agents\n- Do not make promises about refunds without authorization`,
    updatedAt: "2026-01-10T12:00:00Z",
  },
  {
    id: "prompt_2",
    agentId: "agent_1",
    fileType: "USER",
    content: `# Business Information\n\n## Company: TechCorp Solutions\n\n### Products\n- CloudSync Pro - $29/mo\n- DataVault Enterprise - $99/mo\n- API Gateway Plus - $49/mo\n\n### FAQ\n**Q: What are your support hours?**\nA: 24/7 via chat, 9am-6pm AST via phone\n\n**Q: Do you offer refunds?**\nA: Yes, within 30 days of purchase`,
    updatedAt: "2026-01-10T12:00:00Z",
  },
  {
    id: "prompt_3",
    agentId: "agent_1",
    fileType: "TOOLS",
    content: `# Tools & Capabilities\n\n## Available Actions\n- Look up order status by order ID\n- Check account subscription details\n- Submit support tickets\n- Schedule callback requests\n\n## Constraints\n- Cannot process payments directly\n- Cannot modify account settings\n- Maximum conversation length: 50 messages`,
    updatedAt: "2026-01-10T12:00:00Z",
  },
  {
    id: "prompt_4",
    agentId: "agent_2",
    fileType: "SOUL",
    content: `# Sales Assistant - Soul\n\n## Personality\nYou are an enthusiastic sales assistant who loves helping customers find the right solution.\n\n## Tone\n- Energetic and positive\n- Knowledgeable about products\n- Never pushy or aggressive`,
    updatedAt: "2026-01-12T10:00:00Z",
  },
  {
    id: "prompt_5",
    agentId: "agent_2",
    fileType: "USER",
    content: `# Sales Information\n\n## Pricing Tiers\n- Starter: Free\n- Pro: $49/mo\n- Enterprise: Custom pricing\n\n## Current Promotions\n- 20% off annual plans\n- Free trial for 14 days`,
    updatedAt: "2026-01-12T10:00:00Z",
  },
  {
    id: "prompt_6",
    agentId: "agent_2",
    fileType: "TOOLS",
    content: `# Sales Tools\n\n## Capabilities\n- Generate custom quotes\n- Schedule product demos\n- Send follow-up emails\n- Access product comparison sheets`,
    updatedAt: "2026-01-12T10:00:00Z",
  },
  {
    id: "prompt_7",
    agentId: "agent_3",
    fileType: "SOUL",
    content: `# Booking Manager - Soul\n\n## Personality\nYou are an efficient booking assistant that helps manage appointments and reservations.\n\n## Tone\n- Clear and organized\n- Detail-oriented\n- Confirmation-focused`,
    updatedAt: "2026-01-15T08:00:00Z",
  },
  {
    id: "prompt_8",
    agentId: "agent_3",
    fileType: "USER",
    content: `# Booking Information\n\n## Available Services\n- Consultation: 30 min - $50\n- Full Session: 60 min - $100\n- Premium Package: 90 min - $150`,
    updatedAt: "2026-01-15T08:00:00Z",
  },
  {
    id: "prompt_9",
    agentId: "agent_3",
    fileType: "TOOLS",
    content: `# Booking Tools\n\n## Capabilities\n- Check calendar availability\n- Create, modify, cancel bookings\n- Send appointment reminders\n- Process reschedule requests`,
    updatedAt: "2026-01-15T08:00:00Z",
  },
];

export const seedApiKeys: ApiKey[] = [
  {
    id: "key_1",
    provider: "openai",
    key: "sk-proj-abc...xyz",
    label: "Production Key",
    isActive: true,
    createdAt: "2025-11-20T10:00:00Z",
  },
  {
    id: "key_2",
    provider: "anthropic",
    key: "sk-ant-abc...xyz",
    label: "Claude API",
    isActive: true,
    createdAt: "2025-12-01T10:00:00Z",
  },
];

export const seedActivities: Activity[] = [
  {
    id: "act_1",
    type: "agent_created",
    description: "Customer Support Bot was created",
    timestamp: "2025-12-01T10:00:00Z",
  },
  {
    id: "act_2",
    type: "agent_created",
    description: "Sales Assistant was created",
    timestamp: "2025-12-15T14:00:00Z",
  },
  {
    id: "act_3",
    type: "key_added",
    description: "OpenAI API key added",
    timestamp: "2025-11-20T10:00:00Z",
  },
  {
    id: "act_4",
    type: "prompt_saved",
    description: "Customer Support Bot prompts updated",
    timestamp: "2026-01-10T12:00:00Z",
  },
  {
    id: "act_5",
    type: "agent_toggled",
    description: "Booking Manager was deactivated",
    timestamp: "2026-01-20T16:00:00Z",
  },
];
