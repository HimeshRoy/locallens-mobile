import { create } from "zustand";

import { chatApi } from "@/api/chat.api";

interface ChatStoreState {
     totalUnread: number;
     activeConversationId: string | null;
     setTotalUnread: (count: number) => void;
     incrementUnread: (by?: number) => void;
     decrementUnread: (by?: number) => void;
     setActiveConversationId: (id: string | null) => void;
     refreshUnreadCount: () => Promise<void>;
     reset: () => void;
}

export const useChatStore = create<ChatStoreState>((set) => ({
     totalUnread: 0,
     activeConversationId: null,

     setTotalUnread: (count) => set({ totalUnread: Math.max(0, count) }),

     incrementUnread: (by = 1) =>
          set((state) => ({ totalUnread: state.totalUnread + by })),

     decrementUnread: (by = 1) =>
          set((state) => ({ totalUnread: Math.max(0, state.totalUnread - by) })),

     setActiveConversationId: (id) => set({ activeConversationId: id }),

     refreshUnreadCount: async () => {
          try {
               const res = await chatApi.getUnreadCount();
               const count = Number(res?.data?.totalUnread ?? 0);
               set({ totalUnread: Math.max(0, count) });
          } catch {
               // Non-blocking background sync
          }
     },

     reset: () => set({ totalUnread: 0, activeConversationId: null }),
}));
