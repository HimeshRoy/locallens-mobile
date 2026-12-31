import api from "./axios";

export interface Collection {
  id: string;
  name: string;
  emoji?: string;
  description?: string;
  isPrivate: boolean;
  placesCount: number;
  coverImage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CollectionPlace {
  id: string;
  collectionId: string;
  placeId: string;
  createdAt: string;
  place: {
    id: string;
    name: string;
    slug: string;
    description?: string;
    city?: string;
    state?: string;
    country?: string;
    coverImage?: string;
    averageRating?: number;
    totalReviews?: number;
    category?: {
      id: string;
      name: string;
    };
    createdBy?: {
      id: string;
      fullName: string;
      username: string;
    };
  };
}

export interface CollectionDetails {
  id: string;
  userId: string;
  name: string;
  emoji?: string;
  description?: string;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
  places: CollectionPlace[];
}

export const collectionApi = {
  getMine: async () => {
    const response = await api.get(
      "/users/me/collections",
    );

    return response.data;
  },

  create: async (payload: {
    name: string;
    emoji?: string;
    description?: string;
    isPrivate?: boolean;
  }) => {
    const response = await api.post(
      "/collections",
      payload,
    );

    return response.data;
  },

  addPlace: async (
    collectionId: string,
    placeId: string,
  ) => {
    const response = await api.post(
      `/collections/${collectionId}/places`,
      {
        placeId,
      },
    );

    return response.data;
  },

  getById: async (
    collectionId: string,
  ) => {
    const response = await api.get(
      `/collections/${collectionId}`,
    );

    return response.data;
  },

  update: async (
    collectionId: string,
    payload: {
      name?: string;
      emoji?: string;
      description?: string;
      isPrivate?: boolean;
    },
  ) => {
    const response = await api.patch(
      `/collections/${collectionId}`,
      payload,
    );

    return response.data;
  },

  remove: async (
    collectionId: string,
  ) => {
    const response = await api.delete(
      `/collections/${collectionId}`,
    );

    return response.data;
  },

  removePlace: async (
    collectionId: string,
    placeId: string,
  ) => {
    const response = await api.delete(
      `/collections/${collectionId}/places/${placeId}`,
    );

    return response.data;
  },
};   