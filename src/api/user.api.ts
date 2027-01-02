import api from "./axios";

export const userApi = {
  getPublicProfile: async (username: string) => {
    const response = await api.get(`/users/${username}`);
    return response.data;
  },

  searchUsers: async (q: string, limit = 15) => {
    const response = await api.get("/users/search", {
      params: { q, limit },
    });
    return response.data;
  },

  checkUsername: async (username: string) => {
    const response = await api.get("/auth/check-username", {
      params: { username },
    });
    return response.data;
  },

  updateMe: async (payload: {
    fullName?: string;
    username?: string;
    bio?: string;
    city?: string;
    country?: string;
    isPrivate?: boolean;
  }) => {
    const response = await api.patch("/users/me", payload);
    return response.data;
  },

  uploadAvatar: async (file: { uri: string; name: string; type: string }) => {
    const formData = new FormData();

    formData.append("avatar", {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as any);

    const response = await api.post("/users/me/avatar", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  },
};
