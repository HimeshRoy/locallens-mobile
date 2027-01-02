import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { Platform } from "react-native";

import { notificationApi } from "@/api/notification.api";
import { getExpoPushTokenSafe } from "@/services/push-notifications";
import { useAuthStore } from "@/store/auth.store";

let cachedPushToken: string | null = null;

export const getCachedPushToken = () => cachedPushToken;

export function usePushNotifications(isNavigationReady: boolean) {
     const router = useRouter();
     const authState = useAuthStore((s) => s as any);
     const token: string | null = authState?.token ?? null;
     const userId: string = authState?.user?.id ?? "";
     const username: string = authState?.user?.username ?? "";

     const lastHandledResponseId = useRef<string | null>(null);

     const handleNotificationNavigation = useCallback(
          (response: Notifications.NotificationResponse | null) => {
               if (!response) return;

               const responseId = response.notification.request.identifier;
               if (lastHandledResponseId.current === responseId) return;
               lastHandledResponseId.current = responseId;

               const data = (response.notification.request.content.data ?? {}) as Record<string, string>;

               if (data?.type === "CHAT_MESSAGE" && data.conversationId) {
                    router.push({
                         pathname: `/messages/${data.conversationId}` as any,
                         params: {
                              peerName: data.peerName ?? "",
                              peerUsername: data.peerUsername ?? "",
                              peerAvatar: data.peerAvatar ?? "",
                         },
                    });
                    return;
               }

               if (data?.type === "FOLLOW_REQUEST" && userId) {
                    router.push({
                         pathname: "/social/connections" as any,
                         params: {
                              userId,
                              username,
                              initialTab: "requests",
                              isOwner: "true",
                         },
                    });
                    return;
               }

               if (
                    (data?.type === "NEW_FRIEND" || data?.type === "FOLLOW_ACCEPTED") &&
                    data.username
               ) {
                    router.push(`/users/${data.username}` as any);
               }
          },
          [router, userId, username],
     );

     // Register device push token whenever the user is signed in
     useEffect(() => {
          if (!token || !userId) return;

          let cancelled = false;

          (async () => {
               const pushToken = await getExpoPushTokenSafe();
               if (!pushToken || cancelled) return;

               cachedPushToken = pushToken;
               const platform = Platform.OS === "ios" ? "ios" : "android";

               try {
                    await notificationApi.registerPushToken(pushToken, platform);
               } catch (error: any) {
                    console.log(
                         "Save Push Token Error:",
                         error?.response?.data ?? error?.message,
                    );
               }
          })();

          return () => {
               cancelled = true;
          };
     }, [token, userId]);

     // Listen for notification taps only after auth + Stack are mounted
     useEffect(() => {
          if (!token || !isNavigationReady) return;

          const timer = setTimeout(() => {
               Notifications.getLastNotificationResponseAsync().then(
                    handleNotificationNavigation,
               );
          }, 150);

          const sub = Notifications.addNotificationResponseReceivedListener(
               handleNotificationNavigation,
          );

          return () => {
               clearTimeout(timer);
               sub.remove();
          };
     }, [token, isNavigationReady, handleNotificationNavigation]);
}
