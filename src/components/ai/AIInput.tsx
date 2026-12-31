import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Send } from "lucide-react-native";

interface AIInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
}

const AIInput = ({
  value,
  onChange,
  onSend,
  disabled = false,
}: AIInputProps) => {
  const canSend = value.trim().length > 0 && !disabled;

  return (
    <View style={styles.container}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Message LocalLens AI..."
        placeholderTextColor="#a1a1aa"
        multiline
        maxLength={2000}
        style={styles.input}
        editable={!disabled}
        returnKeyType="default"
        blurOnSubmit={false}
      />

      <Pressable
        onPress={onSend}
        disabled={!canSend}
        style={[
          styles.sendButton,
          !canSend && styles.sendButtonDisabled,
        ]}
      >
        <Send
          size={17}
          color="#ffffff"
        />
      </Pressable>
    </View>
  );
};

export default AIInput;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 24,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },

  input: {
    flex: 1,
    maxHeight: 110,
    minHeight: 40,
    paddingHorizontal: 8,
    paddingVertical: 9,
    fontSize: 15,
    lineHeight: 21,
    color: "#18181b",
  },

  sendButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563eb",
    borderRadius: 20,
  },

  sendButtonDisabled: {
    opacity: 0.45,
  },
});