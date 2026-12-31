import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: string;
  profileImage?: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  setAuth: (user: User, token: string) => Promise<void>;
  restoreAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

const TOKEN_KEY = "locallens_token";
const USER_KEY = "locallens_user";

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,

  setAuth: async (user, token) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.setItemAsync(
      USER_KEY,
      JSON.stringify(user),
    );

    set({
      user,
      token,
      isLoading: false,
    });
  },

  restoreAuth: async () => {
    try {
      const token = await SecureStore.getItemAsync(
        TOKEN_KEY,
      );

      const storedUser = await SecureStore.getItemAsync(
        USER_KEY,
      );

      if (token && storedUser) {
        set({
          token,
          user: JSON.parse(storedUser),
          isLoading: false,
        });
        return;
      }

      set({
        token: null,
        user: null,
        isLoading: false,
      });
    } catch {
      set({
        token: null,
        user: null,
        isLoading: false,
      });
    }
  },

  logout: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);

    set({
      user: null,
      token: null,
      isLoading: false,
    });
  },
}));