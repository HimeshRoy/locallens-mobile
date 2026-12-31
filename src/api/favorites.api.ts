import api from "./axios";

export interface Favorite {
  id: string;
  place: {
    id: string;
    name: string;
    slug: string;
    coverImage?: string | null;
    city?: string | null;
    state?: string | null;
    averageRating?: number;
  };
  createdAt: string;
}

export const favoriteApi = {
  getMine: async () => {
    const response = await api.get("/favorites");
    return response.data;
  },

  create: async (placeId: string) => {
    const response = await api.post("/favorites", {
      placeId,
    });

    return response.data;
  },

  remove: async (placeId: string) => {
    const response = await api.delete(`/favorites/${placeId}`);
    return response.data;
  },
};
