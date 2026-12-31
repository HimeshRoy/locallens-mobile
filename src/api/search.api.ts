import api from "./axios";

export const searchApi = {
  searchPlaces: async (query: string) => {
    const response = await api.get("/places", {
      params: {
        search: query,
        limit: 20,
      },
    });

    return response.data;
  },
};
