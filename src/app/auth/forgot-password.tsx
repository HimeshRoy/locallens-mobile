import { useRouter } from "expo-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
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
import OtpCodeInput from "@/components/auth/OtpCodeInput";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = 1 | 2 | 3;

const STEPS: { number: Step; label: string }[] = [
  { number: 1, label: "Email" },
  { number: 2, label: "Verify" },
  { number: 3, label: "Reset" },
];

const checkPasswordStrength = (password: string) => {
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialCharacter = /[^A-Za-z0-9]/.test(password);

  const score = [
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialCharacter,
  ].filter(Boolean).length;

  let label = "Weak";
  if (score >= 5) label = "Strong";
  else if (score >= 3) label = "Medium";

  return {
    score,
    label,
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialCharacter,
  };
};

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const confirmRef = useRef<TextInput>(null);

  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);

  const progressAnim = useRef(new Animated.Value(1)).current;
  const stepOpacity = useRef(new Animated.Value(1)).current;
  const stepTranslateX = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.7)).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const trimmedEmail = email.trim().toLowerCase();
  const isEmailValid = EMAIL_REGEX.test(trimmedEmail);
  const passwordStrength = checkPasswordStrength(newPassword);
  const isPasswordValid = passwordStrength.score === 5;
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: step,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [step, progressAnim]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!resetSuccess) return;
    successScale.setValue(0.65);
    Animated.spring(successScale, {
      toValue: 1,
      stiffness: 260,
      damping: 18,
      useNativeDriver: true,
    }).start();
  }, [resetSuccess, successScale]);

  const transitionToStep = (next: Step) => {
    Keyboard.dismiss();
    setErrorMessage("");
    const dir = next > step ? 1 : -1;
    setStep(next);

    stepOpacity.setValue(0);
    stepTranslateX.setValue(dir * 24);
    Animated.parallel([
      Animated.timing(stepOpacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(stepTranslateX, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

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

  const handleBack = () => {
    if (loading || resending) return;
    setErrorMessage("");
    if (step === 1) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/auth/login");
      }
      return;
    }
    transitionToStep((step - 1) as Step);
  };

  const handleSendCode = async () => {
    if (loading) return;
    if (!isEmailValid) {
      setErrorMessage("Please enter a valid email address.");
      triggerShake();
      return;
    }

    Keyboard.dismiss();
    try {
      setLoading(true);
      setErrorMessage("");

      const res = await authApi.forgotPassword(trimmedEmail);
      setOtp("");
      setResetToken("");
      setResendCooldown(res?.data?.retryAfterSeconds ?? 60);
      transitionToStep(2);
    } catch (error: any) {
      const retryAfter = error?.response?.data?.data?.retryAfterSeconds;
      if (retryAfter) setResendCooldown(retryAfter);
      setErrorMessage(
        error?.response?.data?.message ??
          "Unable to send reset code right now. Please try again.",
      );
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resending || resendCooldown > 0) return;
    try {
      setResending(true);
      setErrorMessage("");
      const res = await authApi.forgotPassword(trimmedEmail);
      setOtp("");
      setResendCooldown(res?.data?.retryAfterSeconds ?? 60);
    } catch (error: any) {
      const retryAfter = error?.response?.data?.data?.retryAfterSeconds;
      if (retryAfter) setResendCooldown(retryAfter);
      setErrorMessage(
        error?.response?.data?.message ?? "Unable to resend code right now.",
      );
      triggerShake();
    } finally {
      setResending(false);
    }
  };

  const handleVerifyCode = async (overrideCode?: string) => {
    const code = (overrideCode ?? otp).trim();
    if (loading) return;
    if (code.length !== 6) {
      setErrorMessage("Enter the 6-digit code sent to your email.");
      triggerShake();
      return;
    }

    Keyboard.dismiss();
    try {
      setLoading(true);
      setErrorMessage("");

      const res = await authApi.verifyResetOtp({
        email: trimmedEmail,
        otp: code,
      });

      const token = res?.data?.resetToken;
      if (!token) {
        throw new Error(
          "Verification succeeded but no reset token was returned.",
        );
      }

      setResetToken(token);
      transitionToStep(3);
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ??
          "Invalid or expired code. Please try again.",
      );
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (loading) return;

    if (!isPasswordValid) {
      setErrorMessage("Please meet all password requirements below.");
      triggerShake();
      return;
    }
    if (!passwordsMatch) {
      setErrorMessage("Passwords do not match.");
      triggerShake();
      return;
    }

    Keyboard.dismiss();
    try {
      setLoading(true);
      setErrorMessage("");

      await authApi.resetPassword({
        email: trimmedEmail,
        resetToken,
        newPassword,
      });

      setResetSuccess(true);
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ??
          "Unable to reset password. Please request a new code.",
      );
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const strengthColor =
    passwordStrength.score <= 2
      ? colors.danger
      : passwordStrength.score <= 4
        ? colors.warning
        : colors.success;

  const progressWidth = progressAnim.interpolate({
    inputRange: [1, 3],
    outputRange: ["33.3%", "100%"],
  });

  const isPrimaryDisabled =
    loading ||
    (step === 1 && !isEmailValid) ||
    (step === 2 && otp.length !== 6) ||
    (step === 3 && (!isPasswordValid || !passwordsMatch));

  if (resetSuccess) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        <StatusBar
          barStyle={isDark ? "light-content" : "dark-content"}
          backgroundColor={colors.background}
        />

        <View style={styles.successScreen}>
          <Animated.View
            style={[
              styles.successIconWrap,
              {
                backgroundColor: colors.successSubtle,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <CheckCircle2 size={38} strokeWidth={2.2} color={colors.success} />
          </Animated.View>

          <Text style={[styles.successTitle, { color: colors.text }]}>
            Password updated
          </Text>
          <Text style={[styles.successSub, { color: colors.textSecondary }]}>
            Your LocalLens password has been changed. Sign in with your new
            password to continue.
          </Text>

          <Pressable
            onPress={() => router.replace("/auth/login")}
            style={({ pressed }) => [
              styles.successButton,
              { backgroundColor: accentBg, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={[styles.primaryButtonText, { color: accentFg }]}>
              Back to Sign In
            </Text>
            <ArrowRight size={17} strokeWidth={2.3} color={accentFg} />
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      {/* Header + Animated Stepper */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={handleBack}
            disabled={loading}
            hitSlop={10}
            accessibilityLabel="Go back"
            style={({ pressed }) => [
              styles.backButton,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <ArrowLeft size={19} color={colors.text} strokeWidth={2.2} />
          </Pressable>

          <Text style={[styles.stepCounter, { color: colors.textMuted }]}>
            STEP {step} OF 3
          </Text>

          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.stepperWrap}>
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: accentBg, width: progressWidth },
              ]}
            />
          </View>

          <View style={styles.stepLabelsRow}>
            {STEPS.map((item) => {
              const isActive = item.number === step;
              const isDone = item.number < step;
              return (
                <View key={item.number} style={styles.stepLabelBtn}>
                  {isDone ? (
                    <Check size={11} strokeWidth={2.8} color={accentBg} />
                  ) : null}
                  <Text
                    style={[
                      styles.stepLabelText,
                      {
                        color: isActive
                          ? colors.text
                          : isDone
                            ? colors.textSecondary
                            : colors.textMuted,
                        fontWeight: isActive ? "700" : "500",
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>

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
              opacity: stepOpacity,
              transform: [
                { translateX: stepTranslateX },
                { translateX: shakeAnim },
              ],
            }}
          >
            {/* STEP 1: EMAIL */}
            {step === 1 ? (
              <View style={styles.stepContent}>
                <View
                  style={[
                    styles.heroBadge,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <KeyRound size={22} strokeWidth={2} color={accentBg} />
                </View>

                <View style={styles.headerBlock}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Forgot password?
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                  >
                    Enter the email linked to your LocalLens account and
                    we&apos;ll send a 6-digit verification code.
                  </Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Email address
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor:
                          focusedField === "email" ? accentBg : colors.border,
                      },
                    ]}
                  >
                    <Mail
                      size={17}
                      strokeWidth={2}
                      color={
                        focusedField === "email" ? accentBg : colors.iconMuted
                      }
                    />
                    <TextInput
                      value={email}
                      onChangeText={(value) => {
                        setEmail(value.trim());
                        if (errorMessage) setErrorMessage("");
                      }}
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="you@example.com"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      onSubmitEditing={handleSendCode}
                      editable={!loading}
                      style={[styles.input, { color: colors.text }]}
                    />
                  </View>
                </View>
              </View>
            ) : null}

            {/* STEP 2: OTP VERIFICATION */}
            {step === 2 ? (
              <View style={styles.stepContent}>
                <View style={styles.headerBlock}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Check your inbox
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                  >
                    Enter the 6-digit code we sent to{" "}
                    <Text style={{ color: colors.text, fontWeight: "700" }}>
                      {trimmedEmail}
                    </Text>
                  </Text>
                </View>

                <OtpCodeInput
                  value={otp}
                  onChange={(code) => {
                    setOtp(code);
                    if (errorMessage) setErrorMessage("");
                  }}
                  onComplete={(code) => handleVerifyCode(code)}
                  disabled={loading}
                  hasError={Boolean(errorMessage)}
                />

                <View style={styles.resendRow}>
                  <Pressable
                    onPress={handleResendCode}
                    disabled={resendCooldown > 0 || resending}
                    hitSlop={8}
                    style={styles.resendBtn}
                  >
                    {resending ? (
                      <ActivityIndicator size="small" color={accentBg} />
                    ) : (
                      <RefreshCw
                        size={14}
                        strokeWidth={2.2}
                        color={resendCooldown > 0 ? colors.textMuted : accentBg}
                      />
                    )}
                    <Text
                      style={[
                        styles.resendText,
                        {
                          color:
                            resendCooldown > 0 ? colors.textMuted : accentBg,
                        },
                      ]}
                    >
                      {resendCooldown > 0
                        ? `Resend code in ${resendCooldown}s`
                        : "Resend code"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => transitionToStep(1)}
                    disabled={loading}
                    hitSlop={8}
                  >
                    <Text
                      style={[
                        styles.changeEmailText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Change email
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* STEP 3: NEW PASSWORD */}
            {step === 3 ? (
              <View style={styles.stepContent}>
                <View style={styles.headerBlock}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Set a new password
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                  >
                    Choose a strong password for{" "}
                    <Text style={{ color: colors.text, fontWeight: "700" }}>
                      {trimmedEmail}
                    </Text>
                  </Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    New password
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor:
                          focusedField === "newPassword"
                            ? accentBg
                            : colors.border,
                      },
                    ]}
                  >
                    <Lock
                      size={17}
                      strokeWidth={2}
                      color={
                        focusedField === "newPassword"
                          ? accentBg
                          : colors.iconMuted
                      }
                    />
                    <TextInput
                      value={newPassword}
                      onChangeText={(value) => {
                        setNewPassword(value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      onFocus={() => setFocusedField("newPassword")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Create a strong password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="next"
                      onSubmitEditing={() => confirmRef.current?.focus()}
                      editable={!loading}
                      style={[styles.input, { color: colors.text }]}
                    />
                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.eyeButton}
                      hitSlop={10}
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

                  {newPassword.length > 0 ? (
                    <View
                      style={[
                        styles.strengthCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.strengthHeader}>
                        <Text
                          style={[
                            styles.strengthTitle,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Password strength
                        </Text>
                        <Text
                          style={[
                            styles.strengthLabel,
                            { color: strengthColor },
                          ]}
                        >
                          {passwordStrength.label}
                        </Text>
                      </View>

                      <View style={styles.strengthBarRow}>
                        {[1, 2, 3, 4, 5].map((segment) => (
                          <View
                            key={segment}
                            style={[
                              styles.strengthSegment,
                              {
                                backgroundColor:
                                  passwordStrength.score >= segment
                                    ? strengthColor
                                    : colors.background,
                              },
                            ]}
                          />
                        ))}
                      </View>

                      <View style={styles.chipsRow}>
                        <RequirementPill
                          valid={passwordStrength.hasMinLength}
                          label="8+ chars"
                        />
                        <RequirementPill
                          valid={passwordStrength.hasUppercase}
                          label="Uppercase"
                        />
                        <RequirementPill
                          valid={passwordStrength.hasLowercase}
                          label="Lowercase"
                        />
                        <RequirementPill
                          valid={passwordStrength.hasNumber}
                          label="Number"
                        />
                        <RequirementPill
                          valid={passwordStrength.hasSpecialCharacter}
                          label="Symbol"
                        />
                      </View>
                    </View>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Confirm password
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor:
                          confirmPassword.length > 0
                            ? passwordsMatch
                              ? colors.success
                              : colors.danger
                            : focusedField === "confirm"
                              ? accentBg
                              : colors.border,
                      },
                    ]}
                  >
                    <ShieldCheck
                      size={17}
                      strokeWidth={2}
                      color={
                        confirmPassword.length > 0
                          ? passwordsMatch
                            ? colors.success
                            : colors.danger
                          : focusedField === "confirm"
                            ? accentBg
                            : colors.iconMuted
                      }
                    />
                    <TextInput
                      ref={confirmRef}
                      value={confirmPassword}
                      onChangeText={(value) => {
                        setConfirmPassword(value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      onFocus={() => setFocusedField("confirm")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Re-enter your new password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!showConfirm}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      onSubmitEditing={handleResetPassword}
                      editable={!loading}
                      style={[styles.input, { color: colors.text }]}
                    />
                    <Pressable
                      onPress={() => setShowConfirm((prev) => !prev)}
                      style={styles.eyeButton}
                      hitSlop={10}
                    >
                      {showConfirm ? (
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

                  {confirmPassword.length > 0 ? (
                    <Text
                      style={[
                        styles.helperText,
                        {
                          color: passwordsMatch
                            ? colors.success
                            : colors.danger,
                        },
                      ]}
                    >
                      {passwordsMatch
                        ? "Passwords match"
                        : "Passwords do not match"}
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}

            {errorMessage ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: colors.dangerSubtle,
                    borderColor: isDark ? "rgba(239, 68, 68, 0.3)" : "#FECACA",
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
          </Animated.View>
        </ScrollView>

        {/* Bottom Dock */}
        <View
          style={[
            styles.footerDock,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={
              step === 1
                ? handleSendCode
                : step === 2
                  ? () => handleVerifyCode()
                  : handleResetPassword
            }
            disabled={isPrimaryDisabled}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: accentBg,
                opacity: isPrimaryDisabled ? 0.38 : pressed ? 0.85 : 1,
              },
            ]}
          >
            {loading ? (
              <View style={styles.btnContent}>
                <ActivityIndicator size="small" color={accentFg} />
                <Text style={[styles.primaryButtonText, { color: accentFg }]}>
                  {step === 1
                    ? "Sending code..."
                    : step === 2
                      ? "Verifying..."
                      : "Updating password..."}
                </Text>
              </View>
            ) : (
              <View style={styles.btnContent}>
                <Text style={[styles.primaryButtonText, { color: accentFg }]}>
                  {step === 1
                    ? "Send Reset Code"
                    : step === 2
                      ? "Verify Code"
                      : "Update Password"}
                </Text>
                <ArrowRight size={17} strokeWidth={2.3} color={accentFg} />
              </View>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RequirementPill({ valid, label }: { valid: boolean; label: string }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: valid ? colors.successSubtle : colors.background,
          borderColor: valid ? colors.success : colors.border,
        },
      ]}
    >
      {valid ? (
        <Check size={11} color={colors.success} strokeWidth={2.7} />
      ) : null}
      <Text
        style={[
          styles.pillText,
          { color: valid ? colors.success : colors.textMuted },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  topBar: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCounter: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  topBarSpacer: { width: 36 },
  stepperWrap: { gap: 8 },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 2 },
  stepLabelsRow: { flexDirection: "row", justifyContent: "space-between" },
  stepLabelBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  stepLabelText: { fontSize: 11.5 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 28,
  },
  stepContent: { gap: 20 },
  heroBadge: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerBlock: { gap: 6 },
  title: { fontSize: 27, fontWeight: "800", letterSpacing: -0.8 },
  subtitle: { fontSize: 14.5, lineHeight: 21 },
  fieldGroup: { gap: 7 },
  label: { fontSize: 13, fontWeight: "700", marginLeft: 2 },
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
  eyeButton: { paddingLeft: 6, height: "100%", justifyContent: "center" },
  resendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  resendBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  resendText: { fontSize: 13, fontWeight: "700" },
  changeEmailText: { fontSize: 13, fontWeight: "600" },
  helperText: { fontSize: 12, fontWeight: "500", marginLeft: 2 },
  strengthCard: {
    marginTop: 4,
    padding: 13,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  strengthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  strengthTitle: { fontSize: 12, fontWeight: "600" },
  strengthLabel: { fontSize: 12, fontWeight: "700" },
  strengthBarRow: { flexDirection: "row", gap: 5 },
  strengthSegment: { flex: 1, height: 4, borderRadius: 2 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pillText: { fontSize: 11.5, fontWeight: "600" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 18,
  },
  errorText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: "500" },
  footerDock: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryButton: {
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  btnContent: { flexDirection: "row", alignItems: "center", gap: 8 },
  primaryButtonText: { fontSize: 15, fontWeight: "700", letterSpacing: -0.1 },
  successScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  successIconWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.6,
    textAlign: "center",
  },
  successSub: {
    marginTop: 8,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: "center",
  },
  successButton: {
    marginTop: 28,
    width: "100%",
    height: 52,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
});
