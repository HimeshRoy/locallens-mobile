import { io, type Socket } from "socket.io-client";

import api from "@/api/axios";

let socket: Socket | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let activeToken: string | null = null;

const getSocketBaseUrl = (): string => {
     const base = api.defaults.baseURL ?? "http://localhost:5000/api/v1";
     return base.replace(/\/api\/v\d+\/?$/i, "").replace(/\/+$/, "");
};

const clearHeartbeat = () => {
     if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
     }
};

export const connectChatSocket = (token: string): Socket => {
     if (socket && activeToken === token) {
          if (!socket.connected) {
               socket.connect();
          }
          return socket;
     }

     disconnectChatSocket();

     activeToken = token;
     socket = io(getSocketBaseUrl(), {
          auth: { token },
          transports: ["websocket", "polling"],
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1200,
          reconnectionDelayMax: 8000,
     });

     socket.on("connect", () => {
          clearHeartbeat();
          heartbeatTimer = setInterval(() => {
               socket?.emit("chat:heartbeat");
          }, 60_000);
     });

     socket.on("disconnect", () => {
          clearHeartbeat();
     });

     return socket;
};

export const getChatSocket = (): Socket | null => socket;

export const disconnectChatSocket = () => {
     clearHeartbeat();
     if (socket) {
          socket.removeAllListeners();
          socket.disconnect();
          socket = null;
     }
     activeToken = null;
};
