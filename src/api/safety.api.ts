import api from "./axios";

export type ReportTargetType = "USER" | "PLACE" | "REVIEW" | "MESSAGE";

export type ReportReason =
     | "SPAM"
     | "HARASSMENT"
     | "INAPPROPRIATE_CONTENT"
     | "FAKE_OR_MISLEADING"
     | "CHILD_SAFETY"
     | "OTHER";

export interface BlockedUserItem {
     id: string;
     fullName: string;
     username: string;
     avatar: string | null;
     blockedAt: string;
}

export const safetyApi = {
     blockUser: async (targetUserId: string) => {
          const response = await api.post(`/safety/blocks/${targetUserId}`);
          return response.data;
     },

     unblockUser: async (targetUserId: string) => {
          const response = await api.delete(`/safety/blocks/${targetUserId}`);
          return response.data;
     },

     getBlockedUsers: async () => {
          const response = await api.get("/safety/blocks");
          return response.data;
     },

     submitReport: async (payload: {
          targetType: ReportTargetType;
          targetId: string;
          reason: ReportReason;
          details?: string;
     }) => {
          const response = await api.post("/safety/reports", payload);
          return response.data;
     },

     deleteAccount: async (confirmText: string) => {
          const response = await api.delete("/safety/account", {
               data: { confirmText },
          });
          return response.data;
     },
};
