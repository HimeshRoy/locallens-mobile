import { StyleSheet, Text, View } from "react-native";

interface AIMessageProps {
  role: "user" | "assistant";
  content: string;
}

const AIMessage = ({ role, content }: AIMessageProps) => {
  const isUser = role === "user";

  return (
    <View
      style={[
        styles.wrapper,
        isUser ? styles.userWrapper : styles.assistantWrapper,
      ]}
    >
      <View
        style={[
          styles.message,
          isUser ? styles.userMessage : styles.assistantMessage,
        ]}
      >
        <Text
          style={[styles.text, isUser ? styles.userText : styles.assistantText]}
        >
          {content}
        </Text>
      </View>
    </View>
  );
};

export default AIMessage;

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    marginBottom: 12,
  },

  userWrapper: {
    alignItems: "flex-end",
  },

  assistantWrapper: {
    alignItems: "flex-start",
  },

  message: {
    maxWidth: "88%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
  },

  userMessage: {
    backgroundColor: "#2563eb",
    borderBottomRightRadius: 7,
  },

  assistantMessage: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderBottomLeftRadius: 7,
  },

  text: {
    fontSize: 15,
    lineHeight: 22,
  },

  userText: {
    color: "#ffffff",
  },

  assistantText: {
    color: "#27272a",
  },
});
