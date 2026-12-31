import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";

import ProfileHeader from "../../components/profile/ProfileHeader";
import ProfileStats from "../../components/profile/ProfileStats";
import ReviewsTab from "../../components/profile/ReviewsTab";
import CollectionsTab from "../../components/profile/CollectionsTab";
import SavedTab from "../../components/profile/SavedTab";
import PlacesTab from "../../components/profile/PlacesTab";
import { authApi } from "../../api/auth.api";
import ProfileTabs from "@/components/profile/ProfileTabs";

export default function ProfileScreen() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { tab } = useLocalSearchParams<{ tab?: string }>();

  const [activeTab, setActiveTab] = useState<
    "reviews" | "collections" | "saved" | "places"
  >("reviews");

  const loadProfile = async (initialLoad = false) => {
    try {
      if (initialLoad) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const response = await authApi.getMe();

      setProfile(response.data);
    } catch (error: any) {
      console.log("Profile Error:", error.response?.data ?? error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProfile(true);

    if (tab === "places") {
      setActiveTab("places");
    }
  }, [tab]);

  const handleRefresh = async () => {
    if (refreshing) return;

    await loadProfile(false);
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />

          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.screen}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Unable to load profile.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563eb"
            colors={["#2563eb"]}
          />
        }
      >
        <ProfileHeader profile={profile} />

        <ProfileStats profile={profile} />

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
    backgroundColor: "#ffffff",
  },

  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 120,
  },

  tabContent: {
    width: "100%",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },

  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: "#71717a",
  },

  errorText: {
    fontSize: 15,
    color: "#dc2626",
  },
});
