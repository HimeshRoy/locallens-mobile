import api from "./axios";

interface LoginPayload {
  identifier: string;
  password: string;
}

interface RegisterPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export const authApi = {
  login: async (payload: LoginPayload) => {
    const response = await api.post("/auth/login", payload);
    return response.data;
  },

  register: async (payload: RegisterPayload) => {
    const response = await api.post("/auth/register", payload);
    return response.data;
  },

  getMe: async () => {
    const response = await api.get("/users/me");
    return response.data;
  },

  getMyReviews: async () => {
    const response = await api.get("/users/me/reviews");
    return response.data;
  },

  checkUsername: async (username: string) => {
    const response = await api.get("/auth/check-username", {
      params: { username },
    });
    return response.data;
  },

  checkEmail: async (email: string) => {
    const response = await api.get("/auth/check-email", {
      params: { email },
    });
    return response.data;
  },
};