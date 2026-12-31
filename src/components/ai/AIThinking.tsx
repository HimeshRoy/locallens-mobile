import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Sparkles } from "lucide-react-native";

const AIThinking = () => {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Sparkles
          size={16}
          color="#2563eb"
          fill="#2563eb"
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>LocalLens AI</Text>

        <View style={styles.status}>
          <ActivityIndicator
            size="small"
            color="#71717a"
          />

          <Text style={styles.text}>
            Thinking...
          </Text>
        </View>
      </View>
    </View>
  );
};

export default AIThinking;

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 20,
    borderBottomLeftRadius: 7,
  },

  iconContainer: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 15,
  },

  content: {
    gap: 3,
  },

  title: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2563eb",
  },

  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  text: {
    fontSize: 13,
    color: "#71717a",
  },
});