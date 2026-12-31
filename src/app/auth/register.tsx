import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { useRouter } from "expo-router";

import { authApi } from "../../api/auth.api";
import { useAuthStore } from "../../store/auth.store";
import { SafeAreaView } from "react-native-safe-area-context";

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

  if (score >= 5) {
    label = "Strong";
  } else if (score >= 3) {
    label = "Medium";
  }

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

export default function RegisterScreen() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );

  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);

  const [checkingUsername, setCheckingUsername] = useState(false);

  const [checkingEmail, setCheckingEmail] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const passwordStrength = checkPasswordStrength(password);

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  useEffect(() => {
    const value = username.trim();

    if (value.length < 3) {
      setUsernameAvailable(null);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setCheckingUsername(true);

        const response = await authApi.checkUsername(value);

        setUsernameAvailable(response.data?.available ?? false);
      } catch {
        setUsernameAvailable(null);
      } finally {
        setCheckingUsername(false);
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [username]);

  useEffect(() => {
    const value = email.trim();

    if (value.length <= 5) {
      setEmailAvailable(null);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setCheckingEmail(true);

        const response = await authApi.checkEmail(value);

        setEmailAvailable(response.data?.available ?? false);
      } catch {
        setEmailAvailable(null);
      } finally {
        setCheckingEmail(false);
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [email]);

  const handleRegister = async () => {
    setErrorMessage("");

    if (!fullName.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (username.trim().length < 3) {
      setErrorMessage("Username must be at least 3 characters.");
      return;
    }

    if (usernameAvailable !== true) {
      setErrorMessage("Please choose an available username.");
      return;
    }

    if (!email.trim()) {
      setErrorMessage("Please enter your email.");
      return;
    }

    if (emailAvailable !== true) {
      setErrorMessage("Please use an available email address.");
      return;
    }

    if (
      !passwordStrength.hasMinLength ||
      !passwordStrength.hasUppercase ||
      !passwordStrength.hasLowercase ||
      !passwordStrength.hasNumber ||
      !passwordStrength.hasSpecialCharacter
    ) {
      setErrorMessage("Please create a stronger password.");
      return;
    }

    if (!passwordsMatch) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await authApi.register({
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
      });

      await setAuth(response.data.user, response.data.token);

      router.replace("/(tabs)");
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message ??
          "Unable to create your account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <View style={styles.brand}>
              <Text style={styles.join}>JOIN</Text>

              <Text style={styles.logo}>LocalLens</Text>

              <Text style={styles.tagline}>
                Share amazing places, help your community and discover hidden
                gems around you.
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardLabel}>CREATE ACCOUNT</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>

                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Enter your full name"
                  placeholderTextColor="#a1a1aa"
                  autoCapitalize="words"
                  editable={!loading}
                  style={styles.input}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Username</Text>

                <TextInput
                  value={username}
                  onChangeText={(value) => {
                    setUsername(value);
                    setUsernameAvailable(null);
                  }}
                  placeholder="Choose a unique username"
                  placeholderTextColor="#a1a1aa"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  style={styles.input}
                />

                {username.trim().length >= 3 && (
                  <View style={styles.statusContainer}>
                    {checkingUsername ? (
                      <Text style={styles.checkingText}>
                        Checking username...
                      </Text>
                    ) : usernameAvailable === true ? (
                      <Text style={styles.successText}>
                        ✓ Username available
                      </Text>
                    ) : usernameAvailable === false ? (
                      <Text style={styles.errorSmallText}>
                        Username already taken
                      </Text>
                    ) : null}
                  </View>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>

                <TextInput
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setEmailAvailable(null);
                  }}
                  placeholder="Enter your email address"
                  placeholderTextColor="#a1a1aa"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  style={styles.input}
                />

                {email.trim().length > 5 && (
                  <View style={styles.statusContainer}>
                    {checkingEmail ? (
                      <Text style={styles.checkingText}>Checking email...</Text>
                    ) : emailAvailable === false ? (
                      <Text style={styles.errorSmallText}>
                        Email already registered
                      </Text>
                    ) : emailAvailable === true ? (
                      <Text style={styles.successText}>✓ Email available</Text>
                    ) : null}
                  </View>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>

                <View style={styles.passwordWrapper}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Create a password"
                    placeholderTextColor="#a1a1aa"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                    style={styles.passwordInput}
                  />

                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                    hitSlop={8}
                  >
                    {showPassword ? (
                      <EyeOff size={20} color="#71717a" />
                    ) : (
                      <Eye size={20} color="#71717a" />
                    )}
                  </Pressable>
                </View>

                {password.length > 0 && (
                  <View style={styles.passwordStrength}>
                    <View style={styles.progressBackground}>
                      <View
                        style={[
                          styles.progress,
                          {
                            width:
                              passwordStrength.score <= 2
                                ? "40%"
                                : passwordStrength.score <= 4
                                  ? "80%"
                                  : "100%",
                          },
                          passwordStrength.score <= 2
                            ? styles.progressWeak
                            : passwordStrength.score <= 4
                              ? styles.progressMedium
                              : styles.progressStrong,
                        ]}
                      />
                    </View>

                    <Text style={styles.strengthLabel}>
                      {passwordStrength.label} Password
                    </Text>

                    <View style={styles.requirements}>
                      <Requirement
                        valid={passwordStrength.hasMinLength}
                        text="At least 8 characters"
                      />

                      <Requirement
                        valid={passwordStrength.hasUppercase}
                        text="One uppercase letter"
                      />

                      <Requirement
                        valid={passwordStrength.hasLowercase}
                        text="One lowercase letter"
                      />

                      <Requirement
                        valid={passwordStrength.hasNumber}
                        text="One number"
                      />

                      <Requirement
                        valid={passwordStrength.hasSpecialCharacter}
                        text="One special character"
                      />
                    </View>
                  </View>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>

                <View style={styles.passwordWrapper}>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm your password"
                    placeholderTextColor="#a1a1aa"
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                    style={styles.passwordInput}
                  />

                  <Pressable
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeButton}
                    hitSlop={8}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={20} color="#71717a" />
                    ) : (
                      <Eye size={20} color="#71717a" />
                    )}
                  </Pressable>
                </View>

                {confirmPassword.length > 0 && (
                  <Text
                    style={
                      passwordsMatch
                        ? styles.successText
                        : styles.errorSmallText
                    }
                  >
                    {passwordsMatch
                      ? "✓ Passwords match"
                      : "✗ Passwords do not match"}
                  </Text>
                )}
              </View>
            </View>

            {errorMessage ? (
              <Text style={styles.errorText}>{errorMessage}</Text>
            ) : null}

            <Pressable
              onPress={handleRegister}
              disabled={loading}
              style={[
                styles.registerButton,
                loading && styles.registerButtonDisabled,
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.registerButtonText}>Create Account</Text>
              )}
            </Pressable>

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>Already have an account?</Text>

              <Pressable
                onPress={() => router.replace("/auth/login")}
                disabled={loading}
              >
                <Text style={styles.loginLink}>Sign In</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const Requirement = ({ valid, text }: { valid: boolean; text: string }) => {
  return (
    <Text style={valid ? styles.requirementValid : styles.requirementInvalid}>
      {valid ? "✓" : "○"} {text}
    </Text>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },

  keyboard: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 30,
  },

  container: {
    paddingHorizontal: 24,
    paddingTop: 35,
  },

  brand: {
    alignItems: "center",
    marginBottom: 28,
  },

  join: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 3,
    color: "#2563eb",
    marginBottom: 4,
  },

  logo: {
    fontFamily:"sans-serif-medium",
    fontSize: 42,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: "#1d4ed8",
  },

  tagline: {
    maxWidth: 340,
    marginTop: 9,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: "#52525b",
  },

  card: {
    backgroundColor: "#ffffff",
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingVertical: 26,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },

  cardLabel: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 2.2,
    color: "#2563eb",
    marginBottom: 20,
  },

  inputGroup: {
    marginBottom: 16,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#3f3f46",
    marginBottom: 7,
  },

  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 16,
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#18181b",
  },

  passwordWrapper: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 16,
    backgroundColor: "#ffffff",
  },

  passwordInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#18181b",
  },

  eyeButton: {
    paddingHorizontal: 15,
  },

  statusContainer: {
    marginTop: 7,
  },

  checkingText: {
    fontSize: 12,
    color: "#71717a",
  },

  successText: {
    marginTop: 7,
    fontSize: 12,
    fontWeight: "600",
    color: "#16a34a",
  },

  errorSmallText: {
    marginTop: 7,
    fontSize: 12,
    fontWeight: "600",
    color: "#dc2626",
  },

  passwordStrength: {
    marginTop: 12,
  },

  progressBackground: {
    height: 7,
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: "#e4e4e7",
  },

  progress: {
    height: "100%",
    borderRadius: 999,
  },

  progressWeak: {
    backgroundColor: "#ef4444",
  },

  progressMedium: {
    backgroundColor: "#eab308",
  },

  progressStrong: {
    backgroundColor: "#22c55e",
  },

  strengthLabel: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#3f3f46",
  },

  requirements: {
    marginTop: 8,
    gap: 4,
  },

  requirementValid: {
    fontSize: 12,
    color: "#16a34a",
  },

  requirementInvalid: {
    fontSize: 12,
    color: "#71717a",
  },

  errorText: {
    marginTop: 14,
    paddingHorizontal: 6,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    textAlign: "center",
    color: "#dc2626",
  },

  registerButton: {
    height: 54,
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
  },

  registerButtonDisabled: {
    opacity: 0.7,
  },

  registerButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },

  loginRow: {
    alignItems: "center",
    marginTop: 20,
  },

  loginText: {
    fontSize: 13,
    color: "#71717a",
  },

  loginLink: {
    marginTop: 5,
    fontSize: 14,
    fontWeight: "700",
    color: "#2563eb",
  },
});
