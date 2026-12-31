import api from "./axios";

export interface AIPlace {
  id: string;
  slug: string;
  name: string;
  description?: string;
  city?: string;
  state?: string;
  coverImage?: string;
  averageRating?: number;
  totalReviews?: number;
  isVerified?: boolean;
  category?: {
    id?: string;
    name?: string;
    icon?: string;
  };
}

export interface AIResponse {
  conversationId: string;
  question: string;
  answer: string;
  places: AIPlace[];
}

export const aiApi = {
  chat: async (message: string, conversationId?: string) => {
    const response = await api.post("/ai/chat", {
      message,
      conversationId,
    });

    return response.data;
  },
};
