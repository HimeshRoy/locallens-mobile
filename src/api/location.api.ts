import api from "./axios";

export const locationApi = {
  reverse: async (
    latitude: number,
    longitude: number
  ) => {
    const response = await api.get("/location/reverse", {
      params: {
        lat: latitude,
        lng: longitude,
      },
    });

    return response.data;
  },

  search: async (query: string) => {
    const response = await api.get("/location/search", {
      params: {
        q: query,
      },
    });

    return response.data;
  },

  directions: async (
    startLat: number,
    startLng: number,
    destinationLat: number,
    destinationLng: number
  ) => {
    const response = await api.get(
      "/location/directions",
      {
        params: {
          startLat,
          startLng,
          destinationLat,
          destinationLng,
        },
      }
    );

    return response.data;
  },
};