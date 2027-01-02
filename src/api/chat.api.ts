import api from "./axios";

export type ChatMessageType = "TEXT" | "PLACE";

export interface ChatPeer {
     id: string;
     fullName: string;
     username: string;
     avatar: string | null;
     isVerified: boolean;
     isOnline: boolean;
}

export interface SharedPlaceSnapshot {
     placeId: string;
     slug: string;
     name: string;
     coverImage: string | null;
     city: string;
     categoryName: string | null;
     averageRating: number;
}

export interface LastMessageSnapshot {
     messageId: string;
     senderId: string;
     type: ChatMessageType;
     text: string;
     placeName?: string | null;
     createdAt: string;
}

export interface ChatConversationItem {
     id: string;
     peer: ChatPeer;
     canMessage?: boolean;
     lastMessage: LastMessageSnapshot | null;
     lastMessageAt: string;
     unreadCount: number;
}

export interface ChatMessageItem {
     id: string;
     conversationId: string;
     senderId: string;
     type: ChatMessageType;
     text: string;
     sharedPlace: SharedPlaceSnapshot | null;
     readAt: string | null;
     isDeletedForEveryone: boolean;
     createdAt: string;
}

export const chatApi = {
     getUnreadCount: async () => {
          const response = await api.get("/chat/unread-count");
          return response.data;
     },

     listConversations: async (before?: string, limit = 20) => {
          const response = await api.get("/chat/conversations", {
               params: { ...(before ? { before } : {}), limit },
          });
          return response.data;
     },

     startConversation: async (targetUserId: string) => {
          const response = await api.post("/chat/conversations", { targetUserId });
          return response.data;
     },

     getMessages: async (conversationId: string, cursor?: string, limit = 30) => {
          const response = await api.get(
               `/chat/conversations/${conversationId}/messages`,
               {
                    params: { ...(cursor ? { cursor } : {}), limit },
               },
          );
          return response.data;
     },

     sendMessage: async (
          conversationId: string,
          payload: { type: ChatMessageType; text?: string; placeId?: string },
     ) => {
          const response = await api.post(
               `/chat/conversations/${conversationId}/messages`,
               payload,
          );
          return response.data;
     },

     markRead: async (conversationId: string) => {
          const response = await api.post(`/chat/conversations/${conversationId}/read`);
          return response.data;
     },

     deleteMessage: async (
          conversationId: string,
          messageId: string,
          scope: "me" | "everyone" = "me",
     ) => {
          const response = await api.delete(
               `/chat/conversations/${conversationId}/messages/${messageId}`,
               { params: { scope } },
          );
          return response.data;
     },
};
