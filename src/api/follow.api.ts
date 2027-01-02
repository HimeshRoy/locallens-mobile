import api from "./axios";

export type RelationshipLabel =
     | "SELF"
     | "NONE"
     | "REQUESTED"
     | "FOLLOWING"
     | "FOLLOWS_YOU"
     | "FRIENDS";

export interface RelationshipSummary {
     status: RelationshipLabel;
     isFollowing: boolean;
     isRequested: boolean;
     followsYou: boolean;
     hasIncomingRequest: boolean;
     isFriend: boolean;
     canMessage: boolean;
}

export interface FollowUserCard {
     id: string;
     fullName: string;
     username: string;
     avatar: string | null;
     bio: string | null;
     isVerified: boolean;
     isPrivate: boolean;
     followersCount: number;
     followingCount: number;
     followedAt?: string;
     relationship: RelationshipSummary;
}

export interface PaginatedFollowList {
     items: FollowUserCard[];
     nextCursor: string | null;
     hasMore: boolean;
}

export const followApi = {
     follow: async (targetUserId: string) => {
          const response = await api.post(`/follows/${targetUserId}`);
          return response.data;
     },

     unfollow: async (targetUserId: string) => {
          const response = await api.delete(`/follows/${targetUserId}`);
          return response.data;
     },

     removeFollower: async (followerId: string) => {
          const response = await api.delete(`/follows/followers/${followerId}`);
          return response.data;
     },

     getStatus: async (targetUserId: string) => {
          const response = await api.get(`/follows/status/${targetUserId}`);
          return response.data;
     },

     getRequests: async (cursor?: string, limit = 20) => {
          const response = await api.get("/follows/requests", {
               params: { ...(cursor ? { cursor } : {}), limit },
          });
          return response.data;
     },

     acceptRequest: async (followerId: string) => {
          const response = await api.post(`/follows/requests/${followerId}/accept`);
          return response.data;
     },

     rejectRequest: async (followerId: string) => {
          const response = await api.post(`/follows/requests/${followerId}/reject`);
          return response.data;
     },

     getFollowers: async (userId: string, cursor?: string, limit = 20) => {
          const response = await api.get(`/follows/${userId}/followers`, {
               params: { ...(cursor ? { cursor } : {}), limit },
          });
          return response.data;
     },

     getFollowing: async (userId: string, cursor?: string, limit = 20) => {
          const response = await api.get(`/follows/${userId}/following`, {
               params: { ...(cursor ? { cursor } : {}), limit },
          });
          return response.data;
     },

     getFriends: async (userId: string, cursor?: string, limit = 20) => {
          const response = await api.get(`/follows/${userId}/friends`, {
               params: { ...(cursor ? { cursor } : {}), limit },
          });
          return response.data;
     },
};
