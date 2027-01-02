import { useRouter } from "expo-router";
import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  Lock,
  LogOut,
  Monitor,
  Moon,
  ShieldOff,
  Sun,
  Trash2,
} from "lucide-react-native";

import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BlockedUsersModal from "@/components/safety/BlockedUsersModal";
import DeleteAccountModal from "@/components/safety/DeleteAccountModal";
import { useAppTheme } from "@/hooks/use-theme";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useUpdateProfile } from "@/hooks/useUpdateProfile";
import { useAuthStore } from "@/store/auth.store";
import { useThemeStore } from "@/store/theme.store";

const BRAND_BLUE = "#1D4ED8";

type ThemeOption = "system" | "light" | "dark";

const THEME_OPTIONS: {
  key: ThemeOption;
  label: string;
  icon: typeof Sun;
}[] = [
  { key: "system", label: "System", icon: Monitor },
  { key: "light", label: "Light", icon: Sun },
  { key: "dark", label: "Dark", icon: Moon },
];

const showFeedback = (message: string, title = "Notice") => {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(title, message);
  }
};

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const themeStore = useThemeStore() as any;
  const currentTheme: ThemeOption =
    themeStore.preference ?? themeStore.mode ?? themeStore.theme ?? "system";

  const { data, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();
  const logout = useAuthStore((state) => state.logout);

  const profile = data?.data;
  const [isPrivate, setIsPrivate] = useState(false);
  const [showBlocked, setShowBlocked] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    if (profile) {
      setIsPrivate(Boolean(profile.isPrivate));
    }
  }, [profile]);

  const handleSelectTheme = (option: ThemeOption) => {
    const setter =
      themeStore.setPreference ?? themeStore.setMode ?? themeStore.setTheme;
    if (typeof setter === "function") {
      setter(option);
    }
  };

  const handlePrivacyToggle = async () => {
    if (updateProfile.isPending) return;

    const nextValue = !isPrivate;
    setIsPrivate(nextValue);

    try {
      await updateProfile.mutateAsync({ isPrivate: nextValue });
      showFeedback(
        nextValue ? "Profile is now private." : "Profile is now public.",
        "Privacy Updated",
      );
    } catch (error: any) {
      setIsPrivate(!nextValue);
      console.log(
        "Privacy Update Error:",
        error.response?.data ?? error.message,
      );
      showFeedback("Failed to update privacy.", "Error");
    }
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to sign out of LocalLens?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          showFeedback("Signed out successfully.", "Signed Out");
          router.replace("/auth/login");
        },
      },
    ]);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View
          style={[
            styles.topBar,
            {
              backgroundColor: colors.background,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={({ pressed }) => [
              styles.backBtn,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
          </Pressable>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Settings
          </Text>
          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.loading}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading settings...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Text style={[styles.topTitle, { color: colors.text }]}>Settings</Text>

        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            APPEARANCE
          </Text>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Theme
            </Text>
            <Text style={[styles.cardSubtitle, { color: colors.textMuted }]}>
              Choose how LocalLens looks on this device.
            </Text>

            <View
              style={[
                styles.segmentedTrack,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = currentTheme === opt.key;

                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => handleSelectTheme(opt.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.segmentItem,
                      active && { backgroundColor: accentBg },
                    ]}
                  >
                    <Icon
                      size={15}
                      strokeWidth={active ? 2.2 : 1.8}
                      color={active ? accentFg : colors.iconMuted}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.segmentText,
                        {
                          color: active ? accentFg : colors.textSecondary,
                          fontWeight: active ? "700" : "500",
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Privacy */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            PRIVACY
          </Text>

          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.row}>
              <View
                style={[
                  styles.rowIcon,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Lock size={18} strokeWidth={1.9} color={colors.icon} />
              </View>

              <View style={styles.rowBody}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Private Profile
                </Text>
                <Text style={[styles.rowSubtitle, { color: colors.textMuted }]}>
                  Only you can view your profile activity.
                </Text>
              </View>

              <Pressable
                onPress={handlePrivacyToggle}
                disabled={updateProfile.isPending}
                accessibilityRole="switch"
                accessibilityState={{ checked: isPrivate }}
                style={[
                  styles.switchTrack,
                  {
                    backgroundColor: isPrivate
                      ? accentBg
                      : isDark
                        ? colors.borderStrong
                        : "#D4D4D8",
                    opacity: updateProfile.isPending ? 0.6 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    {
                      backgroundColor: isPrivate ? accentFg : "#FFFFFF",
                      alignSelf: isPrivate ? "flex-end" : "flex-start",
                    },
                  ]}
                />
              </Pressable>
            </View>
          </View>
          <View
            style={[styles.rowDivider, { backgroundColor: colors.border }]}
          />

          <Pressable
            onPress={() => setShowBlocked(true)}
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: colors.surfacePressed },
            ]}
          >
            <View
              style={[
                styles.rowIcon,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <ShieldOff size={18} strokeWidth={1.9} color={colors.icon} />
            </View>

            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Blocked Users
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textMuted }]}>
                Manage accounts you have blocked.
              </Text>
            </View>

            <ChevronRight size={18} strokeWidth={2} color={colors.iconMuted} />
          </Pressable>
        </View>

        {/* Account */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            ACCOUNT
          </Text>

          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={() =>
                router.push("/profile/settings/verification" as any)
              }
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: colors.surfacePressed },
              ]}
            >
              <View
                style={[
                  styles.rowIcon,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <BadgeCheck size={18} strokeWidth={2} color={accentBg} />
              </View>

              <View style={styles.rowBody}>
                <View style={styles.rowTitleLine}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    Account Verification
                  </Text>
                  {profile?.isVerified ? (
                    <View
                      style={[
                        styles.verifiedChip,
                        { backgroundColor: colors.successSubtle },
                      ]}
                    >
                      <Text
                        style={[
                          styles.verifiedChipText,
                          { color: colors.success },
                        ]}
                      >
                        Verified
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text style={[styles.rowSubtitle, { color: colors.textMuted }]}>
                  Request a verified badge for your contributions.
                </Text>
              </View>

              <ChevronRight
                size={18}
                strokeWidth={2}
                color={colors.iconMuted}
              />
            </Pressable>

            <View
              style={[styles.rowDivider, { backgroundColor: colors.border }]}
            />

            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: colors.dangerSubtle },
              ]}
            >
              <View
                style={[
                  styles.rowIcon,
                  {
                    backgroundColor: colors.dangerSubtle,
                    borderColor: "transparent",
                  },
                ]}
              >
                <LogOut size={18} strokeWidth={1.9} color={colors.danger} />
              </View>

              <View style={styles.rowBody}>
                <Text style={[styles.rowTitle, { color: colors.danger }]}>
                  Log Out
                </Text>
                <Text style={[styles.rowSubtitle, { color: colors.textMuted }]}>
                  Sign out from your account on this device.
                </Text>
              </View>

              <ChevronRight size={18} strokeWidth={2} color={colors.danger} />
            </Pressable>

            <View
              style={[styles.rowDivider, { backgroundColor: colors.border }]}
            />

            <Pressable
              onPress={() => setShowDeleteAccount(true)}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: colors.dangerSubtle },
              ]}
            >
              <View
                style={[
                  styles.rowIcon,
                  {
                    backgroundColor: colors.dangerSubtle,
                    borderColor: "transparent",
                  },
                ]}
              >
                <Trash2 size={18} strokeWidth={1.9} color={colors.danger} />
              </View>

              <View style={styles.rowBody}>
                <Text style={[styles.rowTitle, { color: colors.danger }]}>
                  Delete Account
                </Text>
                <Text style={[styles.rowSubtitle, { color: colors.textMuted }]}>
                  Permanently remove your account and data.
                </Text>
              </View>

              <ChevronRight size={18} strokeWidth={2} color={colors.danger} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <BlockedUsersModal
        visible={showBlocked}
        onClose={() => setShowBlocked(false)}
      />

      <DeleteAccountModal
        visible={showDeleteAccount}
        onClose={() => setShowDeleteAccount(false)}
        onDeleted={async () => {
          await logout();
          showFeedback("Account permanently deleted.", "Account Deleted");
          router.replace("/auth/login");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  topBarSpacer: {
    width: 36,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
    marginBottom: 10,
    marginLeft: 4,
  },
  card: {
    padding: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    marginTop: 3,
    fontSize: 12.5,
    lineHeight: 18,
  },
  segmentedTrack: {
    marginTop: 14,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  segmentItem: {
    flex: 1,
    height: "100%",
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  segmentText: {
    fontSize: 12.5,
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
  },
  rowTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  rowSubtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
  },
  verifiedChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  verifiedChipText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
    justifyContent: "center",
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
  },
});
