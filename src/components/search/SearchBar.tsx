import { Search, X } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  onCancel?: () => void;
  loading?: boolean;
  placeholder?: string;
}

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  onCancel,
  loading = false,
  placeholder = "Search places, cities, or categories",
}: SearchBarProps) {
  const { colors, isDark } = useAppTheme();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  const accentColor = isDark ? "#FFFFFF" : BRAND_BLUE;
  const showCancel = focused || value.length > 0;

  const handleClear = () => {
    onChange("");
    inputRef.current?.focus();
  };

  const handleCancel = () => {
    onChange("");
    inputRef.current?.blur();
    onCancel?.();
  };

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={[
          styles.capsule,
          {
            backgroundColor: colors.surface,
            borderColor: focused ? accentColor : colors.border,
          },
        ]}
      >
        <Search
          size={18}
          strokeWidth={2.1}
          color={focused ? accentColor : colors.iconMuted}
        />

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text }]}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          onSubmitEditing={onSubmit}
        />

        {loading ? (
          <ActivityIndicator size="small" color={accentColor} />
        ) : value.length > 0 ? (
          <Pressable
            onPress={handleClear}
            hitSlop={10}
            accessibilityLabel="Clear search"
            style={[
              styles.clearCircle,
              { backgroundColor: colors.borderStrong },
            ]}
          >
            <X
              size={12}
              strokeWidth={2.6}
              color={isDark ? "#0A0A0A" : "#FFFFFF"}
            />
          </Pressable>
        ) : null}
      </Pressable>

      {showCancel ? (
        <Pressable
          onPress={handleCancel}
          hitSlop={8}
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && styles.cancelPressed,
          ]}
        >
          <Text style={[styles.cancelText, { color: accentColor }]}>
            Cancel
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  capsule: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 15,
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  clearCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: {
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  cancelPressed: {
    opacity: 0.6,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
});
