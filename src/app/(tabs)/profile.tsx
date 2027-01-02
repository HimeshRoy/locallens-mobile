import { useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { RefreshCw, UserX } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { authApi } from "@/api/auth.api";
import CollectionsTab from "@/components/profile/CollectionsTab";
import PlacesTab from "@/components/profile/PlacesTab";
import ProfileHeader from "@/components/profile/ProfileHeader";
import ProfileStats from "@/components/profile/ProfileStats";
import ProfileTabs, { ProfileTab } from "@/components/profile/ProfileTabs";
import ReviewsTab from "@/components/profile/ReviewsTab";
import SavedTab from "@/components/profile/SavedTab";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

export default function ProfileScreen() {
  const { colors, isDark } = useAppTheme();
  const queryClient = useQueryClient();
  const { tab } = useLocalSearchParams<{ tab?: string }>();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>("reviews");

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const loadProfile = useCallback(
    async (mode: "initial" | "refresh" | "silent") => {
      try {
        if (mode === "initial") setLoading(true);
        if (mode === "refresh") setRefreshing(true);

        const response = await authApi.getMe();
        setProfile(response.data);
      } catch (error: any) {
        console.log("Profile Error:", error.response?.data ?? error.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadProfile("initial");
  }, [loadProfile]);

  useEffect(() => {
    if (
      tab === "reviews" ||
      tab === "collections" ||
      tab === "saved" ||
      tab === "places"
    ) {
      setActiveTab(tab);
    }
  }, [tab]);

  useFocusEffect(
    useCallback(() => {
      if (profile) {
        loadProfile("silent");
      }
    }, [profile, loadProfile]),
  );

  const handleRefresh = async () => {
    if (refreshing) return;
    await Promise.all([
      loadProfile("refresh"),
      queryClient.invalidateQueries({ queryKey: ["my-reviews"] }),
      queryClient.invalidateQueries({ queryKey: ["my-collections"] }),
      queryClient.invalidateQueries({ queryKey: ["my-favorites"] }),
      queryClient.invalidateQueries({ queryKey: ["my-places"] }),
    ]);
  };

  if (loading && !profile) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading profile...
          </Text>
        </View>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <View
            style={[
              styles.errorCircle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <UserX size={24} strokeWidth={1.8} color={colors.text} />
          </View>
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Unable to load profile
          </Text>
          <Text style={[styles.errorSubtitle, { color: colors.textSecondary }]}>
            Check your connection and try again.
          </Text>
          <Pressable
            onPress={() => loadProfile("initial")}
            style={({ pressed }) => [
              styles.retryButton,
              {
                backgroundColor: accentBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <RefreshCw size={15} strokeWidth={2.2} color={accentFg} />
            <Text style={[styles.retryText, { color: accentFg }]}>
              Try Again
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.text}
            colors={[accentBg]}
            progressBackgroundColor={colors.surfaceElevated}
          />
        }
      >
        <ProfileHeader profile={profile} />

        <ProfileStats
          profile={profile}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />

        <ProfileTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isOwner={true}
        />

        <View style={styles.tabContent}>
          {activeTab === "reviews" && <ReviewsTab />}
          {activeTab === "collections" && <CollectionsTab />}
          {activeTab === "saved" && <SavedTab />}
          {activeTab === "places" && <PlacesTab />}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  tabContent: {
    width: "100%",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "500",
  },
  errorCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  errorSubtitle: {
    marginTop: 6,
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 999,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
