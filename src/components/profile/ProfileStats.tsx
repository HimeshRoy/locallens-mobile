import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/hooks/use-theme";
import { ProfileTab } from "./ProfileTabs";

const BRAND_BLUE = "#1D4ED8";

interface ProfileStatsProps {
  profile: any;
  activeTab?: ProfileTab;
  onSelectTab?: (tab: ProfileTab) => void;
}

const formatCount = (value: number) => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(value);
};

export default function ProfileStats({
  profile,
  activeTab,
  onSelectTab,
}: ProfileStatsProps) {
  const { colors, isDark } = useAppTheme();

  const accentColor = isDark ? "#FFFFFF" : BRAND_BLUE;
  const activeTileBg = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(29, 78, 216, 0.07)";

  const stats: { key: ProfileTab; value: number; label: string }[] = [
    {
      key: "reviews",
      value: profile?._count?.reviews ?? 0,
      label: "Reviews",
    },
    {
      key: "collections",
      value: profile?._count?.collections ?? 0,
      label: "Collections",
    },
    {
      key: "saved",
      value: profile?._count?.favorites ?? 0,
      label: "Saved",
    },
    {
      key: "places",
      value: profile?._count?.places ?? 0,
      label: "Places",
    },
  ];

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {stats.map((stat, index) => {
          const isActive = activeTab === stat.key;
          const isLast = index === stats.length - 1;

          return (
            <View key={stat.key} style={styles.cellWrap}>
              <Pressable
                onPress={() => onSelectTab?.(stat.key)}
                disabled={!onSelectTab}
                accessibilityRole={onSelectTab ? "button" : "text"}
                accessibilityLabel={`${stat.value} ${stat.label}`}
                style={({ pressed }) => [
                  styles.cell,
                  isActive && { backgroundColor: activeTileBg },
                  pressed &&
                    onSelectTab && { backgroundColor: colors.surfacePressed },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    styles.value,
                    { color: isActive ? accentColor : colors.text },
                  ]}
                >
                  {formatCount(stat.value)}
                </Text>

                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: isActive ? accentColor : colors.textMuted,
                      fontWeight: isActive ? "600" : "500",
                    },
                  ]}
                >
                  {stat.label}
                </Text>
              </Pressable>

              {!isLast ? (
                <View
                  style={[styles.divider, { backgroundColor: colors.border }]}
                />
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 2,
  },
  card: {
    flexDirection: "row",
    alignItems: "stretch",
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
  },
  cellWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  cell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    paddingHorizontal: 4,
    borderRadius: 14,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    marginHorizontal: 1,
  },
  value: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  label: {
    marginTop: 4,
    fontSize: 10.5,
    letterSpacing: 0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
});
