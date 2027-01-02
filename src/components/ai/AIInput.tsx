import { ArrowUp } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface AIInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
}

export default function AIInput({
  value,
  onChange,
  onSend,
  disabled = false,
}: AIInputProps) {
  const { colors, isDark } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const btnScale = useRef(new Animated.Value(1)).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";
  const canSend = value.trim().length > 0 && !disabled;

  const animateBtn = (toValue: number) => {
    Animated.timing(btnScale, {
      toValue,
      duration: 90,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: focused ? accentBg : colors.border,
        },
      ]}
    >
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Ask LocalLens AI..."
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={2000}
        editable={!disabled}
        returnKeyType="default"
        blurOnSubmit={false}
        style={[styles.input, { color: colors.text }]}
      />

      <Pressable
        onPress={onSend}
        disabled={!canSend}
        onPressIn={() => canSend && animateBtn(0.9)}
        onPressOut={() => animateBtn(1)}
        accessibilityRole="button"
        accessibilityLabel="Send message"
      >
        <Animated.View
          style={[
            styles.sendButton,
            {
              backgroundColor: canSend ? accentBg : colors.background,
              borderColor: canSend ? accentBg : colors.border,
              transform: [{ scale: btnScale }],
            },
          ]}
        >
          <ArrowUp
            size={18}
            strokeWidth={2.5}
            color={canSend ? accentFg : colors.iconMuted}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: 25,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 36,
    maxHeight: 108,
    paddingTop: Platform.OS === "ios" ? 8 : 6,
    paddingBottom: Platform.OS === "ios" ? 8 : 6,
    paddingHorizontal: 0,
    fontSize: 15,
    lineHeight: 20,
    textAlignVertical: "center",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
});
