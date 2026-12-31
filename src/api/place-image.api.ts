import api from "./axios";

export interface MobileImageFile {
  uri: string;
  name: string;
  type: string;
}

export const placeImageApi = {
  upload: async (placeId: string, files: MobileImageFile[]) => {
    const formData = new FormData();

    files.forEach((file) => {
      formData.append("images", {
        uri: file.uri,
        name: file.name,
        type: file.type,
      } as any);
    });

    const response = await api.post(`/places/${placeId}/images`, formData);

    return response.data;
  },
};
