import api from "./axios";

export const placesApi = {
  getAll: async (params?: {
    search?: string;
    city?: string;
    category?: string;
    page?: number;
    limit?: number;
  }) => {
    const response = await api.get("/places", {
      params,
    });

    return response.data;
  },

  getNearby: async (latitude: number, longitude: number, radiusKm = 100) => {
    const response = await api.get("/places/nearby", {
      params: {
        lat: latitude,
        lng: longitude,
        radius: radiusKm,
      },
    });

    return response.data;
  },

  getMine: async () => {
    const response = await api.get("/users/me/places");

    return response.data;
  },

  getById: async (placeId: string) => {
    const response = await api.get(`/places/${placeId}`);

    return response.data;
  },

  getBySlug: async (slug: string) => {
    const response = await api.get(`/places/slug/${slug}`);

    return response.data;
  },

  create: async (payload: Record<string, any>) => {
    const response = await api.post("/places", payload);

    return response.data;
  },

  update: async (placeId: string, payload: Record<string, any>) => {
    const response = await api.patch(`/places/${placeId}`, payload);

    return response.data;
  },

  remove: async (placeId: string) => {
    const response = await api.delete(`/places/${placeId}`);

    return response.data;
  },
};
