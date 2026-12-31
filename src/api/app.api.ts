import api from "./axios";

export interface AppVersion {
  version: string;
  versionCode: number;
  apkUrl: string;
  releaseNotes: string;
  forceUpdate: boolean;
}

export const appApi = {
  getLatestVersion: async (): Promise<AppVersion> => {
    const response = await api.get("/app/version");
    return response.data.data;
  },
};
