import * as Application from "expo-application";
import { File, Paths } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import { appApi, type AppVersion } from "../api/app.api";

export const updateService = {
  checkForUpdate: async (): Promise<AppVersion | null> => {
    try {
      const latest = await appApi.getLatestVersion();

      const installedVersionCode = Number(Application.nativeBuildVersion ?? 0);

      if (latest.versionCode > installedVersionCode) {
        return latest;
      }

      return null;
    } catch {
      return null;
    }
  },

  downloadAndInstall: async (apkUrl: string) => {
    const apkFile = new File(Paths.cache, "LocalLens.apk");

    if (apkFile.exists) {
      apkFile.delete();
    }

    const downloadedFile = await File.downloadFileAsync(apkUrl, apkFile);

    const contentUri = downloadedFile.contentUri;

    if (!contentUri) {
      throw new Error("Unable to create APK content URI");
    }

    await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
      data: contentUri,
      type: "application/vnd.android.package-archive",
      flags: 1,
    });
  },
};
