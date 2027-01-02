import { useRouter } from "expo-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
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
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { authApi } from "@/api/auth.api";
import OtpCodeInput from "@/components/auth/OtpCodeInput";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";

const BRAND_BLUE = "#1D4ED8";

type Step = 1 | 2 | 3 | 4;

const STEPS: { number: Step; label: string }[] = [
  { number: 1, label: "Identity" },
  { number: 2, label: "Email" },
  { number: 3, label: "Verify" },
  { number: 4, label: "Security" },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._]{3,30}$/;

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

const getInitials = (name: string, handle: string) => {
  const src = (name || handle).trim();
  if (!src) return "LL";
  const parts = src.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
};

export default function RegisterScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const setAuth = useAuthStore((state) => state.setAuth);

  const usernameRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const [step, setStep] = useState<Step>(1);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken" | "error"
  >("idle");
  const [emailStatus, setEmailStatus] = useState<
    "idle" | "checking" | "available" | "taken" | "error"
  >("idle");

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const progressAnim = useRef(new Animated.Value(1)).current;
  const stepOpacity = useRef(new Animated.Value(1)).current;
  const stepTranslateX = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const trimmedUsername = username.trim().toLowerCase();
  const trimmedEmail = email.trim().toLowerCase();
  const isUsernameFormatValid = USERNAME_REGEX.test(trimmedUsername);
  const isEmailFormatValid = EMAIL_REGEX.test(trimmedEmail);

  const passwordStrength = checkPasswordStrength(password);
  const isPasswordValid = passwordStrength.score === 5;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: step,
      duration: 250,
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
    if (!isUsernameFormatValid) {
      setUsernameStatus("idle");
      return;
    }

    let cancelled = false;
    setUsernameStatus("checking");

    const timeout = setTimeout(async () => {
      try {
        const response = await authApi.checkUsername(trimmedUsername);
        if (cancelled) return;
        setUsernameStatus(response.data?.available ? "available" : "taken");
      } catch {
        if (!cancelled) setUsernameStatus("error");
      }
    }, 420);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [trimmedUsername, isUsernameFormatValid]);

  useEffect(() => {
    if (!isEmailFormatValid) {
      setEmailStatus("idle");
      return;
    }

    let cancelled = false;
    setEmailStatus("checking");

    const timeout = setTimeout(async () => {
      try {
        const response = await authApi.checkEmail(trimmedEmail);
        if (cancelled) return;
        setEmailStatus(response.data?.available ? "available" : "taken");
      } catch {
        if (!cancelled) setEmailStatus("error");
      }
    }, 420);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [trimmedEmail, isEmailFormatValid]);

  const transitionToStep = (next: Step) => {
    if (next === step) return;
    Keyboard.dismiss();
    setErrorMessage("");

    const direction = next > step ? 1 : -1;
    setStep(next);

    stepOpacity.setValue(0);
    stepTranslateX.setValue(direction * 24);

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

  const animateButton = (toValue: number) => {
    Animated.timing(buttonScale, {
      toValue,
      duration: 95,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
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

  const handleStep1Next = () => {
    setErrorMessage("");
    if (!fullName.trim()) {
      setErrorMessage("Please enter your full name.");
      triggerShake();
      return;
    }
    if (!isUsernameFormatValid) {
      setErrorMessage(
        "Username must be 3–30 characters using letters, numbers, dots, or underscores.",
      );
      triggerShake();
      return;
    }
    if (usernameStatus === "checking") {
      setErrorMessage("Checking username availability...");
      return;
    }
    if (usernameStatus === "taken") {
      setErrorMessage("That username is already taken. Try another one.");
      triggerShake();
      return;
    }
    transitionToStep(2);
  };

  const handleStep2SendOtp = async () => {
    if (loading) return;
    setErrorMessage("");

    if (!isEmailFormatValid) {
      setErrorMessage("Please enter a valid email address.");
      triggerShake();
      return;
    }
    if (emailStatus === "checking") {
      setErrorMessage("Checking email availability...");
      return;
    }
    if (emailStatus === "taken") {
      setErrorMessage("An account with this email already exists.");
      triggerShake();
      return;
    }

    // If this exact email was already verified in this session, skip straight to Step 4
    if (verificationToken && verifiedEmail === trimmedEmail) {
      transitionToStep(4);
      return;
    }

    Keyboard.dismiss();
    try {
      setLoading(true);
      const res = await authApi.sendRegisterOtp(trimmedEmail);
      setOtp("");
      setResendCooldown(res?.data?.retryAfterSeconds ?? 60);
      transitionToStep(3);
    } catch (error: any) {
      const retryAfter = error?.response?.data?.data?.retryAfterSeconds;
      if (retryAfter) {
        setResendCooldown(retryAfter);
        transitionToStep(3);
        return;
      }
      setErrorMessage(
        error?.response?.data?.message ??
          "Unable to send verification code. Please try again.",
      );
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resending || resendCooldown > 0) return;
    try {
      setResending(true);
      setErrorMessage("");
      const res = await authApi.sendRegisterOtp(trimmedEmail);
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

  const handleStep3VerifyOtp = async (overrideCode?: string) => {
    if (loading) return;
    const code = (overrideCode ?? otp).trim();

    if (code.length !== 6) {
      setErrorMessage(
        "Enter the 6-digit verification code sent to your email.",
      );
      triggerShake();
      return;
    }

    Keyboard.dismiss();
    try {
      setLoading(true);
      setErrorMessage("");

      const res = await authApi.verifyRegisterOtp({
        email: trimmedEmail,
        otp: code,
      });

      const token = res?.data?.verificationToken;
      if (!token) {
        throw new Error("Verification token missing.");
      }

      setVerificationToken(token);
      setVerifiedEmail(trimmedEmail);
      transitionToStep(4);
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

  const handleRegister = async () => {
    if (loading) return;
    setErrorMessage("");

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
    if (!verificationToken || verifiedEmail !== trimmedEmail) {
      setErrorMessage("Please verify your email first.");
      transitionToStep(2);
      return;
    }

    Keyboard.dismiss();
    try {
      setLoading(true);

      const response = await authApi.register({
        fullName: fullName.trim(),
        username: trimmedUsername,
        email: trimmedEmail,
        password,
        verificationToken,
      });

      await setAuth(response.data.user, response.data.token);
      router.replace("/(tabs)");
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ??
          "Unable to create your account. Please try again.",
      );
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const canProceedStep1 =
    fullName.trim().length > 0 &&
    isUsernameFormatValid &&
    (usernameStatus === "available" || usernameStatus === "error");

  const canProceedStep2 =
    isEmailFormatValid &&
    (emailStatus === "available" || emailStatus === "error");

  const canProceedStep3 = otp.length === 6;
  const canSubmitStep4 = isPasswordValid && passwordsMatch;

  const isPrimaryDisabled =
    loading ||
    (step === 1 && !canProceedStep1) ||
    (step === 2 && !canProceedStep2) ||
    (step === 3 && !canProceedStep3) ||
    (step === 4 && !canSubmitStep4);

  const strengthColor =
    passwordStrength.score <= 2
      ? colors.danger
      : passwordStrength.score <= 4
        ? colors.warning
        : colors.success;

  const progressWidth = progressAnim.interpolate({
    inputRange: [1, 4],
    outputRange: ["25%", "100%"],
  });

  const handlePrimaryPress = () => {
    if (step === 1) handleStep1Next();
    else if (step === 2) handleStep2SendOtp();
    else if (step === 3) handleStep3VerifyOtp();
    else handleRegister();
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

      {/* Top Navigation & 4-Step Animated Stepper */}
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
            STEP {step} OF 4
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
                <Pressable
                  key={item.number}
                  disabled={!isDone || loading}
                  onPress={() => isDone && transitionToStep(item.number)}
                  hitSlop={6}
                  style={styles.stepLabelBtn}
                >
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
                </Pressable>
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
            {/* ================= STEP 1: IDENTITY ================= */}
            {step === 1 ? (
              <View style={styles.stepContent}>
                <View style={styles.headerBlock}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Create your identity
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                  >
                    Choose the name and handle people will see on your places,
                    reviews, and collections.
                  </Text>
                </View>

                <View
                  style={[
                    styles.previewCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.previewAvatar,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.previewInitials, { color: accentBg }]}>
                      {getInitials(fullName, trimmedUsername)}
                    </Text>
                  </View>

                  <View style={styles.flex}>
                    <Text
                      numberOfLines={1}
                      style={[styles.previewName, { color: colors.text }]}
                    >
                      {fullName.trim() || "Your Name"}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.previewHandle,
                        { color: colors.textMuted },
                      ]}
                    >
                      @{trimmedUsername || "username"}
                    </Text>
                  </View>

                  {usernameStatus === "available" ? (
                    <View
                      style={[
                        styles.readyChip,
                        { backgroundColor: colors.successSubtle },
                      ]}
                    >
                      <Check
                        size={11}
                        strokeWidth={2.8}
                        color={colors.success}
                      />
                      <Text
                        style={[
                          styles.readyChipText,
                          { color: colors.success },
                        ]}
                      >
                        Available
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Full name
                  </Text>

                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor:
                          focusedField === "fullName"
                            ? accentBg
                            : colors.border,
                      },
                    ]}
                  >
                    <User
                      size={17}
                      strokeWidth={2}
                      color={
                        focusedField === "fullName"
                          ? accentBg
                          : colors.iconMuted
                      }
                    />
                    <TextInput
                      value={fullName}
                      onChangeText={(value) => {
                        setFullName(value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      onFocus={() => setFocusedField("fullName")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Enter your full name"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="words"
                      returnKeyType="next"
                      onSubmitEditing={() => usernameRef.current?.focus()}
                      editable={!loading}
                      style={[styles.input, { color: colors.text }]}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Username
                  </Text>

                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor:
                          usernameStatus === "taken"
                            ? colors.danger
                            : usernameStatus === "available"
                              ? colors.success
                              : focusedField === "username"
                                ? accentBg
                                : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.atPrefix,
                        {
                          color:
                            focusedField === "username"
                              ? accentBg
                              : colors.textMuted,
                        },
                      ]}
                    >
                      @
                    </Text>
                    <TextInput
                      ref={usernameRef}
                      value={username}
                      onChangeText={(value) => {
                        setUsername(value.replace(/\s+/g, "").toLowerCase());
                        if (errorMessage) setErrorMessage("");
                      }}
                      onFocus={() => setFocusedField("username")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="choose_a_handle"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      onSubmitEditing={handleStep1Next}
                      editable={!loading}
                      style={[styles.input, { color: colors.text }]}
                    />

                    <View style={styles.statusSlot}>
                      {usernameStatus === "checking" ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.textMuted}
                        />
                      ) : usernameStatus === "available" ? (
                        <Check
                          size={18}
                          color={colors.success}
                          strokeWidth={2.5}
                        />
                      ) : usernameStatus === "taken" ? (
                        <X size={18} color={colors.danger} strokeWidth={2.5} />
                      ) : null}
                    </View>
                  </View>

                  {trimmedUsername.length > 0 && !isUsernameFormatValid ? (
                    <Text
                      style={[styles.helperText, { color: colors.textMuted }]}
                    >
                      Use 3–30 characters: letters, numbers, dots, or
                      underscores.
                    </Text>
                  ) : null}
                  {usernameStatus === "available" ? (
                    <Text
                      style={[styles.helperText, { color: colors.success }]}
                    >
                      @{trimmedUsername} is available
                    </Text>
                  ) : null}
                  {usernameStatus === "taken" ? (
                    <Text style={[styles.helperText, { color: colors.danger }]}>
                      That username is already taken
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* ================= STEP 2: EMAIL ================= */}
            {step === 2 ? (
              <View style={styles.stepContent}>
                <View style={styles.headerBlock}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Verify your email
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                  >
                    We&apos;ll send a quick 6-digit code to confirm this email
                    belongs to you.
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
                          emailStatus === "taken"
                            ? colors.danger
                            : emailStatus === "available"
                              ? colors.success
                              : focusedField === "email"
                                ? accentBg
                                : colors.border,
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
                        const next = value.trim();
                        setEmail(next);
                        if (next.toLowerCase() !== verifiedEmail) {
                          setVerificationToken("");
                          setVerifiedEmail("");
                        }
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
                      onSubmitEditing={handleStep2SendOtp}
                      editable={!loading}
                      style={[styles.input, { color: colors.text }]}
                    />

                    <View style={styles.statusSlot}>
                      {emailStatus === "checking" ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.textMuted}
                        />
                      ) : emailStatus === "available" ? (
                        <Check
                          size={18}
                          color={colors.success}
                          strokeWidth={2.5}
                        />
                      ) : emailStatus === "taken" ? (
                        <X size={18} color={colors.danger} strokeWidth={2.5} />
                      ) : null}
                    </View>
                  </View>

                  {emailStatus === "available" ? (
                    <Text
                      style={[styles.helperText, { color: colors.success }]}
                    >
                      Email is ready — we&apos;ll send your code next
                    </Text>
                  ) : null}
                  {emailStatus === "taken" ? (
                    <Text style={[styles.helperText, { color: colors.danger }]}>
                      This email is already registered
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* ================= STEP 3: OTP VERIFICATION ================= */}
            {step === 3 ? (
              <View style={styles.stepContent}>
                <View style={styles.headerBlock}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Enter verification code
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                  >
                    We sent a 6-digit code to{" "}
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
                  onComplete={(code) => handleStep3VerifyOtp(code)}
                  disabled={loading}
                  hasError={Boolean(errorMessage)}
                />

                <View style={styles.resendRow}>
                  <Pressable
                    onPress={handleResendOtp}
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
                        ? `Resend in ${resendCooldown}s`
                        : "Resend code"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => transitionToStep(2)}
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

            {/* ================= STEP 4: SECURITY ================= */}
            {step === 4 ? (
              <View style={styles.stepContent}>
                <View style={styles.headerBlock}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Secure your account
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                  >
                    Email verified! Create a strong password for @
                    {trimmedUsername}.
                  </Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Password
                  </Text>

                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor:
                          focusedField === "password"
                            ? accentBg
                            : colors.border,
                      },
                    ]}
                  >
                    <Lock
                      size={17}
                      strokeWidth={2}
                      color={
                        focusedField === "password"
                          ? accentBg
                          : colors.iconMuted
                      }
                    />
                    <TextInput
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      onFocus={() => setFocusedField("password")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Create a strong password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="next"
                      onSubmitEditing={() =>
                        confirmPasswordRef.current?.focus()
                      }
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

                  {password.length > 0 ? (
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
                            : focusedField === "confirmPassword"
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
                          : focusedField === "confirmPassword"
                            ? accentBg
                            : colors.iconMuted
                      }
                    />
                    <TextInput
                      ref={confirmPasswordRef}
                      value={confirmPassword}
                      onChangeText={(value) => {
                        setConfirmPassword(value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      onFocus={() => setFocusedField("confirmPassword")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Re-enter your password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      onSubmitEditing={handleRegister}
                      editable={!loading}
                      style={[styles.input, { color: colors.text }]}
                    />

                    <Pressable
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                      style={styles.eyeButton}
                      hitSlop={10}
                    >
                      {showConfirmPassword ? (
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

        {/* Anchored Bottom Action Dock */}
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
            onPress={() => setAcceptedTerms((prev) => !prev)}
            style={styles.termsRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: acceptedTerms }}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: acceptedTerms ? "#1D4ED8" : colors.border,
                  backgroundColor: acceptedTerms ? "#1D4ED8" : "transparent",
                },
              ]}
            >
              {acceptedTerms ? (
                <Check size={13} strokeWidth={3} color="#FFFFFF" />
              ) : null}
            </View>

            <Text style={[styles.termsText, { color: colors.textSecondary }]}>
              I agree to LocalLens's{" "}
              <Text
                onPress={() => Linking.openURL("https://locallensai.in/terms")}
                style={styles.termsLink}
              >
                Terms & Community Guidelines
              </Text>{" "}
              and{" "}
              <Text
                onPress={() =>
                  Linking.openURL("https://locallensai.in/privacy-policy")
                }
                style={styles.termsLink}
              >
                Privacy Policy
              </Text>
              .
            </Text>
          </Pressable>

          <Pressable
            onPress={handlePrimaryPress}
            disabled={isPrimaryDisabled}
            onPressIn={() => !isPrimaryDisabled && animateButton(0.97)}
            onPressOut={() => animateButton(1)}
          >
            <Animated.View
              style={[
                styles.primaryButton,
                {
                  backgroundColor: accentBg,
                  opacity: isPrimaryDisabled ? 0.38 : 1,
                  transform: [{ scale: buttonScale }],
                },
              ]}
            >
              {loading ? (
                <View style={styles.btnContent}>
                  <ActivityIndicator size="small" color={accentFg} />
                  <Text style={[styles.primaryButtonText, { color: accentFg }]}>
                    {step === 2
                      ? "Sending code..."
                      : step === 3
                        ? "Verifying..."
                        : "Creating account..."}
                  </Text>
                </View>
              ) : step === 4 ? (
                <Text style={[styles.primaryButtonText, { color: accentFg }]}>
                  Create Account
                </Text>
              ) : (
                <View style={styles.btnContent}>
                  <Text style={[styles.primaryButtonText, { color: accentFg }]}>
                    {step === 2
                      ? "Send Verification Code"
                      : step === 3
                        ? "Verify Email"
                        : "Continue"}
                  </Text>
                  <ArrowRight size={17} color={accentFg} strokeWidth={2.3} />
                </View>
              )}
            </Animated.View>
          </Pressable>

          <View style={styles.loginRow}>
            <Text style={[styles.loginPrompt, { color: colors.textSecondary }]}>
              Already have an account?
            </Text>
            <Pressable
              onPress={() => router.replace("/auth/login")}
              disabled={loading}
              hitSlop={8}
            >
              <Text style={[styles.loginLink, { color: accentBg }]}>
                Sign in
              </Text>
            </Pressable>
          </View>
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
    gap: 3,
  },
  stepLabelText: { fontSize: 11 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 28,
  },
  stepContent: { gap: 20 },
  headerBlock: { gap: 6 },
  title: { fontSize: 27, fontWeight: "800", letterSpacing: -0.8 },
  subtitle: { fontSize: 14.5, lineHeight: 21 },
  previewCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  previewAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  previewInitials: { fontSize: 15, fontWeight: "800", letterSpacing: -0.2 },
  previewName: { fontSize: 15, fontWeight: "700", letterSpacing: -0.2 },
  previewHandle: { marginTop: 1, fontSize: 12.5, fontWeight: "500" },
  readyChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  readyChipText: { fontSize: 11, fontWeight: "700" },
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
  atPrefix: { fontSize: 16, fontWeight: "700" },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 15,
    paddingVertical: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  statusSlot: { width: 24, alignItems: "center", justifyContent: "center" },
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
  helperText: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 17,
    marginLeft: 2,
  },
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
    paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  primaryButton: {
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  btnContent: { flexDirection: "row", alignItems: "center", gap: 8 },
  primaryButtonText: { fontSize: 15, fontWeight: "700", letterSpacing: -0.1 },
  loginRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  loginPrompt: { fontSize: 13.5 },
  loginLink: { fontSize: 13.5, fontWeight: "700" },

  termsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 12,
    marginBottom: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  termsText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  termsLink: {
    color: "#1D4ED8",
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});
