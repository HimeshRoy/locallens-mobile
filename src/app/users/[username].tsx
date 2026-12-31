import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import Navbar from "../../components/Navbar";
import PublicReviewsTab from "../../components/profile/PublicReviewsTab";
import PublicProfileHeader from "../../components/profile/PublicProfileHeader";
import PublicProfileStats from "../../components/profile/PublicProfileStats";
import { userApi } from "../../api/user.api";
import ProfileTabs, { ProfileTab } from "../../components/profile/ProfileTabs";
import PublicCollectionsTab from "../../components/profile/PublicCollectionsTab";
import PublicPlacesTab from "../../components/profile/PublicPlacesTab";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PublicProfileScreen() {
  const router = useRouter();

  const { username } = useLocalSearchParams<{
    username: string;
  }>();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>("reviews");

  const loadProfile = async (initialLoad = false) => {
    if (!username) return;

    try {
      if (initialLoad) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const response = await userApi.getPublicProfile(username);

      setProfile(response?.data ?? null);
    } catch (error: any) {
      console.log(
        "Public Profile Error:",
        error.response?.data ?? error.message,
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProfile(true);
  }, [username]);

  const handleRefresh = async () => {
    if (refreshing) return;

    await loadProfile(false);
  };

  const handleShare = async () => {
    if (!profile?.username) return;

    const url = `https://web.locallensai.in/users/${profile.username}`;

    try {
      await Share.share({
        title: `${profile.fullName} on LocalLens`,
        message: `Check out @${profile.username} on LocalLens.\n${url}`,
        url,
      });
    } catch (error: any) {
      if (error?.message !== "User did not share") {
        console.log("Share Error:", error);
      }
    }
  };

  const handleFollow = () => {
    console.log("Follow API not connected yet.");
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />

          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Profile not found</Text>

          <Text style={styles.errorText}>This user may no longer exist.</Text>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563eb"
            colors={["#2563eb"]}
          />
        }
      >
        <PublicProfileHeader
          profile={profile}
          onFollow={handleFollow}
          onShare={handleShare}
        />

        <PublicProfileStats profile={profile} />

        <ProfileTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isOwner={false}
        />

        <View style={styles.tabContent}>
          {activeTab === "reviews" && <PublicReviewsTab profile={profile} />}

          {activeTab === "collections" && (
            <PublicCollectionsTab profile={profile} />
          )}

          {activeTab === "places" && <PublicPlacesTab profile={profile} />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  scroll: {
    width: "100%",
  },

  content: {
    width: "100%",
    paddingHorizontal: 10,
    paddingBottom: 120,
  },

  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginTop: 8,
  },

  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 10,
  },

  tabContent: {
    width: "100%",
    marginTop: 20,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  emptySection: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 30,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3f3f46",
  },

  emptyText: {
    maxWidth: 300,
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    color: "#a1a1aa",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: "#71717a",
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#18181b",
  },

  errorText: {
    marginTop: 8,
    fontSize: 14,
    textAlign: "center",
    color: "#71717a",
  },
});