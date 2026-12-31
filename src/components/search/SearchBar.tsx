import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Search, X } from "lucide-react-native";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
}

const SearchBar = ({ value, onChange, onSubmit }: SearchBarProps) => {
  return (
    <View style={styles.container}>
      <Search size={20} color="#71717a" />

      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Search places, cities, categories..."
        placeholderTextColor="#a1a1aa"
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={onSubmit}
      />

      {value.length > 0 && (
        <Pressable onPress={() => onChange("")} hitSlop={10}>
          <X size={19} color="#71717a" />
        </Pressable>
      )}
    </View>
  );
};

export default SearchBar;

const styles = StyleSheet.create({
  container: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 18,
  },

  input: {
    flex: 1,
    fontSize: 15,
    color: "#18181b",
    paddingVertical: 0,
  },
});
