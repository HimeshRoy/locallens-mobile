import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";
const CODE_LENGTH = 6;

interface OtpCodeInputProps {
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  autoFocus?: boolean;
}

export default function OtpCodeInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  hasError = false,
  autoFocus = true,
}: OtpCodeInputProps) {
  const { colors, isDark } = useAppTheme();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const cursorOpacity = useRef(new Animated.Value(1)).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;

  useEffect(() => {
    if (!focused) {
      cursorOpacity.setValue(0);
      return;
    }

    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(cursorOpacity, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }),
      ]),
    );

    blink.start();
    return () => blink.stop();
  }, [focused, cursorOpacity]);

  const handleChangeText = (raw: string) => {
    const cleaned = raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
    onChange(cleaned);
    if (cleaned.length === CODE_LENGTH && cleaned !== value) {
      onComplete?.(cleaned);
    }
  };

  return (
    <Pressable
      onPress={() => !disabled && inputRef.current?.focus()}
      style={styles.container}
    >
      <View pointerEvents="none" style={styles.boxesRow}>
        {Array.from({ length: CODE_LENGTH }).map((_, index) => {
          const digit = value[index] ?? "";
          const isCurrent =
            focused &&
            (index === value.length ||
              (value.length === CODE_LENGTH && index === CODE_LENGTH - 1));
          const isFilled = digit.length > 0;

          return (
            <View
              key={index}
              style={[
                styles.box,
                {
                  backgroundColor: colors.surface,
                  borderColor: hasError
                    ? colors.danger
                    : isCurrent
                      ? accentBg
                      : isFilled
                        ? colors.borderStrong
                        : colors.border,
                  borderWidth: isCurrent || hasError ? 1.5 : 1,
                },
              ]}
            >
              {isFilled ? (
                <Text
                  allowFontScaling={false}
                  style={[styles.digit, { color: colors.text }]}
                >
                  {digit}
                </Text>
              ) : isCurrent ? (
                <Animated.View
                  style={[
                    styles.cursor,
                    { backgroundColor: accentBg, opacity: cursorOpacity },
                  ]}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Transparent overlay TextInput so tap, paste, and OS OTP autofill work reliably */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={CODE_LENGTH}
        editable={!disabled}
        autoFocus={autoFocus}
        caretHidden
        selectionColor="transparent"
        style={styles.hiddenInput}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    width: "100%",
  },
  boxesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  box: {
    flex: 1,
    height: 58,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  digit: {
    fontSize: 23,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  cursor: {
    width: 2,
    height: 24,
    borderRadius: 1,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.01,
    color: "transparent",
    fontSize: 1,
  },
});
