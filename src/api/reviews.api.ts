import api from "./axios";

export interface CreateReviewPayload {
  placeId: string;
  rating: number;
  comment?: string;
}

export interface Review {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    username: string;
    avatar?: string | null;
  };
}

export interface PlaceReviewsResponse {
  averageRating: number;
  totalReviews: number;
  reviews: Review[];
}

export const reviewApi = {
  create: async (payload: CreateReviewPayload) => {
    const response = await api.post("/reviews", payload);
    return response.data;
  },

  getPlaceReviews: async (placeId: string) => {
    const response = await api.get(
      `/reviews/place/${placeId}`,
    );

    return response.data;
  },

  update: async (
    reviewId: string,
    payload: {
      rating?: number;
      comment?: string;
    },
  ) => {
    const response = await api.patch(
      `/reviews/${reviewId}`,
      payload,
    );

    return response.data;
  },

  remove: async (reviewId: string) => {
    const response = await api.delete(
      `/reviews/${reviewId}`,
    );

    return response.data;
  },
};