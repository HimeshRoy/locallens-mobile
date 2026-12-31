import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from "react-native";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import {
  BadgeCheck,
  ChevronRight,
  LogOut,
  Lock,
} from "lucide-react-native";

import Navbar from "../../components/Navbar";
import BottomNavigation from "../../components/BottomNavigation";
import { useMyProfile } from "../../hooks/useMyProfile";
import { useUpdateProfile } from "../../hooks/useUpdateProfile";
import { useAuthStore } from "../../store/auth.store";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SettingsScreen() {
  const router = useRouter();

  const { data, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const logout = useAuthStore((state) => state.logout);

  const profile = data?.data;

  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    if (profile) {
      setIsPrivate(profile.isPrivate ?? false);
    }
  }, [profile]);

  const handlePrivacyToggle = async () => {
    if (updateProfile.isPending) return;

    const newValue = !isPrivate;

    setIsPrivate(newValue);

    try {
      await updateProfile.mutateAsync({
        isPrivate: newValue,
      });

      ToastAndroid.show(
        newValue
          ? "Profile is now private."
          : "Profile is now public.",
        ToastAndroid.SHORT,
      );
    } catch (error: any) {
      setIsPrivate(!newValue);

      console.log(
        "Privacy Update Error:",
        error.response?.data ?? error.message,
      );

      ToastAndroid.show(
        "Failed to update privacy.",
        ToastAndroid.SHORT,
      );
    }
  };

  const handleLogout = async () => {
    await logout();

    ToastAndroid.show(
      "Logged out successfully.",
      ToastAndroid.SHORT,
    );

    router.replace("/auth/login");
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <View style={styles.loading}>
          <ActivityIndicator
            size="large"
            color="#2563eb"
          />

          <Text style={styles.loadingText}>
            Loading settings...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Navbar />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Settings</Text>

            <Text style={styles.subtitle}>
              Manage your account and privacy.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Privacy
            </Text>

            <Text style={styles.sectionDescription}>
              Control who can see your profile.
            </Text>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingIcon}>
              <Lock
                size={19}
                strokeWidth={1.8}
                color="#18181b"
              />
            </View>

            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>
                Private Profile
              </Text>

              <Text style={styles.settingDescription}>
                Only you can view your profile.
              </Text>
            </View>

            <Pressable
              onPress={handlePrivacyToggle}
              disabled={updateProfile.isPending}
              style={[
                styles.switch,
                isPrivate && styles.switchActive,
              ]}
            >
              <View
                style={[
                  styles.switchThumb,
                  isPrivate && styles.switchThumbActive,
                ]}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Account
            </Text>

            <Text style={styles.sectionDescription}>
              Manage your account session.
            </Text>
          </View>

          <Pressable
            onPress={() =>
              router.push(
                "/profile/settings/verification" as any,
              )
            }
            style={styles.accountRow}
          >
            <View style={styles.settingIcon}>
              <BadgeCheck
                size={19}
                strokeWidth={1.8}
                color="#2563eb"
              />
            </View>

            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>
                Account Verification
              </Text>

              <Text style={styles.settingDescription}>
                Request a verified badge for your account.
              </Text>
            </View>

            <ChevronRight
              size={20}
              strokeWidth={1.8}
              color="#a1a1aa"
            />
          </Pressable>

          <Pressable
            onPress={handleLogout}
            style={styles.logoutRow}
          >
            <View style={styles.logoutIcon}>
              <LogOut
                size={19}
                strokeWidth={1.8}
                color="#dc2626"
              />
            </View>

            <View style={styles.settingContent}>
              <Text style={styles.logoutTitle}>
                Logout
              </Text>

              <Text style={styles.logoutDescription}>
                Sign out from your account.
              </Text>
            </View>

            <ChevronRight
              size={20}
              strokeWidth={1.8}
              color="#f87171"
            />
          </Pressable>
        </View>
      </ScrollView>

      <BottomNavigation />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#fafafa",
  },

  scroll: {
    flex: 1,
  },

  content: {
    width: "100%",
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 120,
  },

  header: {
    marginBottom: 26,
  },

  headerText: {
    width: "100%",
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#18181b",
  },

  subtitle: {
    marginTop: 3,
    fontSize: 13,
    color: "#71717a",
  },

  card: {
    marginBottom: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 22,
    backgroundColor: "#ffffff",
  },

  sectionHeader: {
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  sectionDescription: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: "#71717a",
  },

  settingRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: "#f0f0f2",
    borderRadius: 18,
  },

  accountRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: "#dbeafe",
    borderRadius: 18,
    backgroundColor: "#f8fbff",
  },

  logoutRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 18,
    backgroundColor: "#fffafa",
  },

  settingIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#f4f4f5",
  },

  logoutIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#fef2f2",
  },

  settingContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
  },

  settingTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },

  settingDescription: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 17,
    color: "#71717a",
  },

  logoutTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#dc2626",
  },

  logoutDescription: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 17,
    color: "#f87171",
  },

  switch: {
    width: 52,
    height: 30,
    justifyContent: "center",
    paddingHorizontal: 3,
    borderRadius: 15,
    backgroundColor: "#d4d4d8",
  },

  switchActive: {
    backgroundColor: "#2563eb",
  },

  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },

  switchThumbActive: {
    alignSelf: "flex-end",
  },

  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: "#71717a",
  },
});