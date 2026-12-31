import api from "./axios";

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  createdAt?: string;
}

export interface ConversationMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt?: string;
}

export interface ConversationDetails {
  id: string;
  title: string;
  messages: ConversationMessage[];
  createdAt?: string;
  updatedAt?: string;
}

export const conversationApi = {
  getConversations: async () => {
    const response = await api.get("/ai/conversations");
    return response.data;
  },

  getConversation: async (id: string) => {
    const response = await api.get(`/ai/conversations/${id}`);
    return response.data;
  },

  deleteConversation: async (id: string) => {
    const response = await api.delete(`/ai/conversations/${id}`);
    return response.data;
  },
};
