import { useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { authApi } from "../../api/auth.api";
import { useAuthStore } from "../../store/auth.store";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const router = useRouter();

  const setAuth = useAuthStore((state) => state.setAuth);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async () => {
    if (!identifier.trim() || !password.trim()) {
      setErrorMessage("Please enter your email/username and password.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      const response = await authApi.login({
        identifier: identifier.trim(),
        password,
      });

      await setAuth(response.data.user, response.data.token);
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message ??
          "Unable to sign in. Please check your credentials.",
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
        <View style={styles.container}>
          <View style={styles.brand}>
            <Text style={styles.explore}>EXPLORE</Text>

            <Text style={styles.logo}>LocalLens</Text>

            <Text style={styles.tagline}>
              Discover hidden cafés, restaurants, parks and local gems shared by
              people around you.
            </Text>
          </View>

          <View style={styles.loginCard}>
            <Text style={styles.heading}>Sign in</Text>

            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email or Username</Text>

                <TextInput
                  autoFocus
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder="Enter your email or username"
                  placeholderTextColor="#a1a1aa"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  style={styles.input}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>

                <View style={styles.passwordWrapper}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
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
                      <EyeOff size={20} color="#71717a" strokeWidth={1.8} />
                    ) : (
                      <Eye size={20} color="#71717a" strokeWidth={1.8} />
                    )}
                  </Pressable>
                </View>
              </View>

              <Pressable style={styles.forgotButton} disabled={loading}>
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </Pressable>

              {errorMessage ? (
                <Text style={styles.errorText}>{errorMessage}</Text>
              ) : null}

              <Pressable
                onPress={handleLogin}
                disabled={loading}
                style={[
                  styles.loginButton,
                  loading && styles.loginButtonDisabled,
                ]}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.loginButtonText}>Sign In</Text>
                )}
              </Pressable>

              <View style={styles.signupRow}>
                <Text style={styles.signupText}>Don't have an account?</Text>

                <Pressable
                  onPress={() => router.push("/auth/register")}
                  disabled={loading}
                >
                  <Text style={styles.signupLink}>Create Account</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },

  keyboard: {
    flex: 1,
  },

  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
  },

  brand: {
    alignItems: "center",
    marginBottom: 30,
  },

  explore: {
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
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: "#52525b",
  },

  loginCard: {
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

  heading: {
    fontSize: 25,
    fontWeight: "700",
    color: "#18181b",
    textAlign: "center",
    marginBottom: 24,
  },

  form: {
    width: "100%",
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

  forgotButton: {
    alignSelf: "flex-end",
    paddingVertical: 4,
    marginBottom: 12,
  },

  forgotText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2563eb",
  },

  errorText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: "#dc2626",
    textAlign: "center",
    marginBottom: 12,
  },

  loginButton: {
    height: 54,
    borderRadius: 16,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
  },

  loginButtonDisabled: {
    opacity: 0.7,
  },

  loginButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },

  signupRow: {
    alignItems: "center",
    marginTop: 20,
  },

  signupText: {
    fontSize: 13,
    color: "#71717a",
  },

  signupLink: {
    fontSize: 14,
    fontWeight: "700",
    color: "#2563eb",
    marginTop: 5,
  },
});
