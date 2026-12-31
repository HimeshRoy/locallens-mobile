import {
  Folder,
  Heart,
  MapPin,
  Star,
} from "lucide-react-native";
import {
  Pressable,
  StyleSheet,
  View,
} from "react-native";

export type ProfileTab =
  | "reviews"
  | "collections"
  | "saved"
  | "places";

interface ProfileTabsProps {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  isOwner?: boolean;
}

const tabs = [
  {
    key: "reviews" as const,
    icon: Star,
  },
  {
    key: "collections" as const,
    icon: Folder,
  },
  {
    key: "saved" as const,
    icon: Heart,
  },
  {
    key: "places" as const,
    icon: MapPin,
  },
];

export default function ProfileTabs({
  activeTab,
  onTabChange,
  isOwner = true,
}: ProfileTabsProps) {
  const visibleTabs = isOwner
    ? tabs
    : tabs.filter((tab) => tab.key !== "saved");

  return (
    <View style={styles.container}>
      {visibleTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            onPress={() => onTabChange(tab.key)}
            style={styles.tab}
          >
            <Icon
              size={21}
              strokeWidth={isActive ? 2.2 : 1.7}
              color={
                isActive
                  ? "#18181b"
                  : "#a1a1aa"
              }
            />

            {isActive && (
              <View style={styles.activeIndicator} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
  },

  tab: {
    position: "relative",
    flex: 1,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  activeIndicator: {
    position: "absolute",
    bottom: -1,
    left: 16,
    right: 16,
    height: 2,
    borderRadius: 2,
    backgroundColor: "#18181b",
  },
});