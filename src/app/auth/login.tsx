import { useRouter } from "expo-router";
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Sparkles,
  User,
  X,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { authApi } from "@/api/auth.api";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";

const BRAND_BLUE = "#1D4ED8";

const HIGHLIGHTS = [
  { icon: MapPin, label: "Local Gems" },
  { icon: Compass, label: "Live Map" },
  { icon: Sparkles, label: "AI Guide" },
];

export default function LoginScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const setAuth = useAuthStore((state) => state.setAuth);

  const passwordRef = useRef<TextInput>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<
    "identifier" | "password" | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Entrance, press, and error-shake animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(16)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";
  const canSubmit = identifier.trim().length > 0 && password.length > 0;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const triggerShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 8,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -8,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 5,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateButton = (toValue: number) => {
    Animated.timing(buttonScale, {
      toValue,
      duration: 95,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const handleLogin = async () => {
    if (loading) return;

    if (!identifier.trim() || !password.trim()) {
      setErrorMessage("Please enter your email or username and password.");
      triggerShake();
      return;
    }

    Keyboard.dismiss();

    try {
      setLoading(true);
      setErrorMessage("");

      const response = await authApi.login({
        identifier: identifier.trim(),
        password,
      });

      await setAuth(response.data.user, response.data.token);
      router.replace("/(tabs)");
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message ??
          "Unable to sign in. Please check your credentials and try again.",
      );
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {/* Brand Hero */}
            <View style={styles.brandBlock}>
              <View style={styles.brandTopRow}>
                <View
                  style={[
                    styles.logoBadge,
                    {
                      backgroundColor: accentBg,
                    },
                  ]}
                >
                  <MapPin size={22} strokeWidth={2.4} color={accentFg} />
                </View>

                <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
                  LOCAL DISCOVERY
                </Text>
              </View>

              <Text style={[styles.wordmark, { color: colors.brandLogo }]}>
                LocalLens
              </Text>

              <Text style={[styles.tagline, { color: colors.textSecondary }]}>
                Sign in to explore cafés, restaurants, parks, and curated local
                gems around you.
              </Text>

              {/* Subtle Feature Pills */}
              <View style={styles.pillsRow}>
                {HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <View
                      key={item.label}
                      style={[
                        styles.highlightPill,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon size={12} strokeWidth={2.2} color={accentBg} />
                      <Text
                        style={[
                          styles.highlightText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Sign-In Form */}
            <Animated.View
              style={[styles.form, { transform: [{ translateX: shakeAnim }] }]}
            >
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Email or username
                </Text>

                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.surface,
                      borderColor:
                        focusedField === "identifier"
                          ? accentBg
                          : colors.border,
                    },
                  ]}
                >
                  <User
                    size={17}
                    strokeWidth={2}
                    color={
                      focusedField === "identifier"
                        ? accentBg
                        : colors.iconMuted
                    }
                  />

                  <TextInput
                    value={identifier}
                    onChangeText={(value) => {
                      setIdentifier(value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    onFocus={() => setFocusedField("identifier")}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Enter email or @username"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    editable={!loading}
                    style={[styles.input, { color: colors.text }]}
                  />

                  {identifier.length > 0 && !loading ? (
                    <Pressable
                      onPress={() => setIdentifier("")}
                      hitSlop={10}
                      accessibilityLabel="Clear email or username"
                      style={[
                        styles.clearCircle,
                        { backgroundColor: colors.borderStrong },
                      ]}
                    >
                      <X
                        size={11}
                        strokeWidth={2.6}
                        color={isDark ? "#0A0A0A" : "#FFFFFF"}
                      />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.passwordLabelRow}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Password
                  </Text>
                  <Pressable
                    onPress={() => router.push("/auth/forgot-password" as any)}
                    disabled={loading}
                    hitSlop={8}
                  >
                    <Text style={[styles.forgotLink, { color: accentBg }]}>
                      Forgot password?
                    </Text>
                  </Pressable>
                </View>

                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.surface,
                      borderColor:
                        focusedField === "password" ? accentBg : colors.border,
                    },
                  ]}
                >
                  <Lock
                    size={17}
                    strokeWidth={2}
                    color={
                      focusedField === "password" ? accentBg : colors.iconMuted
                    }
                  />

                  <TextInput
                    ref={passwordRef}
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    onFocus={() => setFocusedField("password")}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Enter your password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                    editable={!loading}
                    style={[styles.input, { color: colors.text }]}
                  />

                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={10}
                    accessibilityLabel={
                      showPassword ? "Hide password" : "Show password"
                    }
                    style={styles.eyeBtn}
                  >
                    {showPassword ? (
                      <EyeOff
                        size={18}
                        color={colors.iconMuted}
                        strokeWidth={1.9}
                      />
                    ) : (
                      <Eye
                        size={18}
                        color={colors.iconMuted}
                        strokeWidth={1.9}
                      />
                    )}
                  </Pressable>
                </View>
              </View>

              {errorMessage ? (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: colors.dangerSubtle,
                      borderColor: isDark
                        ? "rgba(239, 68, 68, 0.3)"
                        : "#FECACA",
                    },
                  ]}
                >
                  <AlertCircle
                    size={16}
                    color={colors.danger}
                    strokeWidth={2.1}
                  />
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              <Pressable
                onPress={handleLogin}
                disabled={loading || !canSubmit}
                onPressIn={() => !loading && canSubmit && animateButton(0.97)}
                onPressOut={() => animateButton(1)}
              >
                <Animated.View
                  style={[
                    styles.primaryButton,
                    {
                      backgroundColor: accentBg,
                      opacity: loading || !canSubmit ? 0.42 : 1,
                      transform: [{ scale: buttonScale }],
                    },
                  ]}
                >
                  {loading ? (
                    <View style={styles.btnContent}>
                      <ActivityIndicator size="small" color={accentFg} />
                      <Text
                        style={[styles.primaryButtonText, { color: accentFg }]}
                      >
                        Signing in...
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.btnContent}>
                      <Text
                        style={[styles.primaryButtonText, { color: accentFg }]}
                      >
                        Sign In
                      </Text>
                      <ArrowRight
                        size={17}
                        strokeWidth={2.3}
                        color={accentFg}
                      />
                    </View>
                  )}
                </Animated.View>
              </Pressable>
            </Animated.View>

            {/* Footer */}
            <View style={styles.footer}>
              <View style={styles.dividerRow}>
                <View
                  style={[
                    styles.dividerLine,
                    { backgroundColor: colors.border },
                  ]}
                />
                <Text
                  style={[styles.dividerLabel, { color: colors.textMuted }]}
                >
                  NEW HERE?
                </Text>
                <View
                  style={[
                    styles.dividerLine,
                    { backgroundColor: colors.border },
                  ]}
                />
              </View>

              <Pressable
                onPress={() => router.push("/auth/register")}
                disabled={loading}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  {
                    backgroundColor: pressed
                      ? colors.surfacePressed
                      : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.secondaryButtonText, { color: colors.text }]}
                >
                  Create a LocalLens Account
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  brandBlock: {
    marginBottom: 32,
  },
  brandTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
  },
  wordmark: {
    fontSize: 38,
    fontWeight: "800",
    letterSpacing: -1.4,
  },
  tagline: {
    marginTop: 8,
    fontSize: 14.5,
    lineHeight: 22,
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 18,
  },
  highlightPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  highlightText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: -0.1,
    marginLeft: 2,
  },
  inputBox: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 14,
    paddingRight: 12,
    borderRadius: 15,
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
  eyeBtn: {
    paddingLeft: 6,
    height: "100%",
    justifyContent: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
  primaryButton: {
    height: 54,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  btnContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 15.5,
    fontWeight: "700",
    letterSpacing: -0.1,
  },
  footer: {
    marginTop: 30,
    gap: 16,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  secondaryButton: {
    height: 50,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    fontSize: 14.5,
    fontWeight: "700",
    letterSpacing: -0.1,
  },
  passwordLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  forgotLink: {
    fontSize: 12.5,
    fontWeight: "700",
  },
});
