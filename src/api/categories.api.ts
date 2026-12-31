import api from "./axios";

export const categoriesApi = {
  getAll: async () => {
    const response = await api.get("/categories");
    return response.data;
  },
};