import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { useChatStore } from "@/store/chat.store";

// Configure how notifications behave if one arrives while the app is open
Notifications.setNotificationHandler({
     handleNotification: async (notification) => {
          const data = notification.request.content.data as Record<string, string>;
          const activeConvId = useChatStore.getState().activeConversationId;

          // Suppress banner if user is already viewing this exact chat thread
          const isViewingSameChat =
               data?.type === "CHAT_MESSAGE" &&
               Boolean(activeConvId) &&
               data?.conversationId === activeConvId;

          return {
               shouldShowBanner: !isViewingSameChat,
               shouldShowList: !isViewingSameChat,
               shouldPlaySound: !isViewingSameChat,
               shouldSetBadge: true,
          };
     },
});

export const setupAndroidNotificationChannels = async () => {
     if (Platform.OS !== "android") return;

     await Promise.all([
          Notifications.setNotificationChannelAsync("messages", {
               name: "Messages",
               importance: Notifications.AndroidImportance.MAX,
               vibrationPattern: [0, 220, 180, 220],
               lightColor: "#1D4ED8",
               sound: "default",
          }),
          Notifications.setNotificationChannelAsync("social", {
               name: "Follow Requests & Friends",
               importance: Notifications.AndroidImportance.HIGH,
               vibrationPattern: [0, 200],
               lightColor: "#1D4ED8",
               sound: "default",
          }),
     ]);
};

export const getExpoPushTokenSafe = async (): Promise<string | null> => {
     try {
          // Channels must exist before permission prompt / token fetch on Android 13+
          await setupAndroidNotificationChannels();

          const { status: existingStatus } =
               await Notifications.getPermissionsAsync();
          let finalStatus = existingStatus;

          if (existingStatus !== "granted") {
               const { status } = await Notifications.requestPermissionsAsync();
               finalStatus = status;
          }

          if (finalStatus !== "granted") {
               return null;
          }

          const projectId =
               Constants?.expoConfig?.extra?.eas?.projectId ??
               Constants?.easConfig?.projectId;

          if (!projectId) {
               console.log(
                    "Push skipped: missing EAS projectId (run `eas init` and build a dev client).",
               );
               return null;
          }

          const tokenResult = await Notifications.getExpoPushTokenAsync({
               projectId,
          });
          return tokenResult.data;
     } catch (error: any) {
          console.log("Push Token Registration Skipped:", error?.message ?? error);
          return null;
     }
};
