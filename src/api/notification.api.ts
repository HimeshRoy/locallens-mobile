import api from "./axios";

export const notificationApi = {
     registerPushToken: async (token: string, platform: "android" | "ios") => {
          const response = await api.post("/notifications/push-token", {
               token,
               platform,
          });
          return response.data;
     },

     unregisterPushToken: async (token: string) => {
          const response = await api.delete("/notifications/push-token", {
               data: { token },
          });
          return response.data;
     },
};
