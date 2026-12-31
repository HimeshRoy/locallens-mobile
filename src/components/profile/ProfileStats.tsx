import { StyleSheet, Text, View } from "react-native";

interface ProfileStatsProps {
  profile: any;
}

export default function ProfileStats({
  profile,
}: ProfileStatsProps) {
  const stats = [
    {
      value: profile?._count?.reviews ?? 0,
      label: "Reviews",
    },
    {
      value: profile?._count?.collections ?? 0,
      label: "Collections",
    },
    {
      value: profile?._count?.favorites ?? 0,
      label: "Saved",
    },
    {
      value: profile?._count?.places ?? 0,
      label: "Places",
    },
  ];

  return (
    <View style={styles.container}>
      {stats.map((stat) => (
        <View
          key={stat.label}
          style={styles.stat}
        >
          <Text style={styles.value}>
            {stat.value}
          </Text>

          <Text style={styles.label}>
            {stat.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    marginTop: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#f0f0f2",
  },

  stat: {
    flex: 1,
    alignItems: "center",
  },

  value: {
    fontSize: 17,
    fontWeight: "700",
    color: "#18181b",
  },

  label: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: "500",
    color: "#71717a",
  },
});