import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { ArrowLeft, Camera, Check, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-theme";
import { useCheckUsername } from "@/hooks/useCheckUsername";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useUpdateProfile } from "@/hooks/useUpdateProfile";
import { useUploadAvatar } from "@/hooks/useUploadAvatar";

const BRAND_BLUE = "#1D4ED8";

const showFeedback = (message: string, title = "Notice") => {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(title, message);
  }
};

const getInitials = (fullName?: string, username?: string) => {
  const source = (fullName || username || "").trim();
  if (!source) return "U";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

export default function EditProfileScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const { data, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();

  const profile = data?.data;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    bio: "",
    city: "",
    country: "",
  });
  const [preview, setPreview] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;

    setForm({
      fullName: profile.fullName ?? "",
      username: profile.username ?? "",
      bio: profile.bio ?? "",
      city: profile.city ?? "",
      country: profile.country ?? "",
    });
    setPreview(profile.avatar ?? null);
  }, [profile]);

  const trimmedUsername = form.username.trim();
  const usernameChanged = trimmedUsername !== (profile?.username ?? "");

  const { data: usernameData, isLoading: checkingUsername } = useCheckUsername(
    trimmedUsername,
    usernameChanged && trimmedUsername.length >= 3,
  );

  const usernameAvailable = usernameChanged
    ? usernameData?.data?.available
    : true;

  const hasProfileChanges =
    form.fullName !== (profile?.fullName ?? "") ||
    form.username !== (profile?.username ?? "") ||
    form.bio !== (profile?.bio ?? "") ||
    form.city !== (profile?.city ?? "") ||
    form.country !== (profile?.country ?? "");

  const canSave =
    hasProfileChanges &&
    form.fullName.trim().length > 0 &&
    trimmedUsername.length >= 3 &&
    !checkingUsername &&
    usernameAvailable !== false &&
    !updateProfile.isPending &&
    !uploadAvatar.isPending;

  const updateField = (
    field: "fullName" | "username" | "bio" | "city" | "country",
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleAvatarPress = async () => {
    if (uploadAvatar.isPending) return;

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow photo access to change your profile picture.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const previousAvatar = preview;

      setPreview(asset.uri);

      try {
        await uploadAvatar.mutateAsync({
          uri: asset.uri,
          name: asset.fileName ?? `avatar-${Date.now()}.jpg`,
          type: asset.mimeType ?? "image/jpeg",
        });

        showFeedback("Profile photo updated.", "Updated");
      } catch (error: any) {
        setPreview(previousAvatar);
        console.log(
          "Avatar Upload Error:",
          error.response?.data ?? error.message,
        );
        showFeedback(
          error.response?.data?.message ??
            "Unable to update your profile photo.",
          "Upload failed",
        );
      }
    } catch (error: any) {
      console.log("Image Picker Error:", error.message);
      showFeedback("Unable to select a profile photo.", "Error");
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    if (!form.fullName.trim()) {
      Alert.alert("Full name required", "Please enter your full name.");
      return;
    }

    if (trimmedUsername.length < 3) {
      Alert.alert(
        "Invalid username",
        "Username must be at least 3 characters.",
      );
      return;
    }

    if (usernameChanged && !checkingUsername && usernameAvailable === false) {
      Alert.alert("Username unavailable", "Please choose another username.");
      return;
    }

    if (checkingUsername) return;

    if (!hasProfileChanges) {
      router.back();
      return;
    }

    try {
      await updateProfile.mutateAsync({
        fullName: form.fullName.trim(),
        username: trimmedUsername,
        bio: form.bio.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
      });

      showFeedback("Profile updated.", "Saved");
      router.back();
    } catch (error: any) {
      console.log(
        "Update Profile Error:",
        error.response?.data ?? error.message,
      );
      showFeedback(
        error.response?.data?.message ?? "Unable to update your profile.",
        "Update failed",
      );
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading profile...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <View style={styles.loading}>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            Unable to load profile.
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.backButtonSmall,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.backButtonSmallText, { color: colors.text }]}>
              Go Back
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {/* Top Sub-Screen Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Text style={[styles.topTitle, { color: colors.text }]}>
          Edit Profile
        </Text>

        <View style={styles.topBarSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <Pressable
              onPress={handleAvatarPress}
              disabled={uploadAvatar.isPending}
              style={styles.avatarWrapper}
            >
              {preview ? (
                <Image
                  source={{ uri: preview }}
                  style={[
                    styles.avatar,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                />
              ) : (
                <View
                  style={[
                    styles.avatarFallback,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.avatarInitials, { color: colors.text }]}>
                    {getInitials(form.fullName, form.username)}
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.cameraButton,
                  {
                    backgroundColor: accentBg,
                    borderColor: colors.background,
                  },
                ]}
              >
                {uploadAvatar.isPending ? (
                  <ActivityIndicator size="small" color={accentFg} />
                ) : (
                  <Camera size={16} strokeWidth={2.2} color={accentFg} />
                )}
              </View>
            </Pressable>

            <Pressable
              onPress={handleAvatarPress}
              disabled={uploadAvatar.isPending}
              hitSlop={8}
            >
              <Text
                style={[
                  styles.changePhoto,
                  {
                    color: uploadAvatar.isPending ? colors.textMuted : accentBg,
                  },
                ]}
              >
                {uploadAvatar.isPending
                  ? "Uploading photo..."
                  : "Change profile photo"}
              </Text>
            </Pressable>
          </View>

          {/* Profile Info Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              PROFILE INFORMATION
            </Text>

            <View style={styles.fields}>
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Full name
                </Text>
                <TextInput
                  value={form.fullName}
                  onChangeText={(value) => updateField("fullName", value)}
                  onFocus={() => setFocusedField("fullName")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter your full name"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor:
                        focusedField === "fullName" ? accentBg : colors.border,
                    },
                  ]}
                  returnKeyType="next"
                  editable={!updateProfile.isPending}
                />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Username
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: colors.surface,
                      borderColor:
                        usernameChanged && usernameAvailable === false
                          ? colors.danger
                          : usernameChanged && usernameAvailable === true
                            ? colors.success
                            : focusedField === "username"
                              ? accentBg
                              : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.atPrefix, { color: colors.textMuted }]}>
                    @
                  </Text>
                  <TextInput
                    value={form.username}
                    onChangeText={(value) =>
                      updateField(
                        "username",
                        value.replace(/\s+/g, "").toLowerCase(),
                      )
                    }
                    onFocus={() => setFocusedField("username")}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Enter your username"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.inputWithStatus, { color: colors.text }]}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    editable={!updateProfile.isPending}
                  />

                  <View style={styles.statusSlot}>
                    {usernameChanged && trimmedUsername.length >= 3 ? (
                      checkingUsername ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.textMuted}
                        />
                      ) : usernameAvailable === true ? (
                        <Check
                          size={17}
                          strokeWidth={2.4}
                          color={colors.success}
                        />
                      ) : usernameAvailable === false ? (
                        <X size={17} strokeWidth={2.4} color={colors.danger} />
                      ) : null
                    ) : null}
                  </View>
                </View>

                {usernameChanged && trimmedUsername.length >= 3 ? (
                  <Text
                    style={[
                      styles.usernameStatus,
                      {
                        color: checkingUsername
                          ? colors.textMuted
                          : usernameAvailable
                            ? colors.success
                            : colors.danger,
                      },
                    ]}
                  >
                    {checkingUsername
                      ? "Checking username..."
                      : usernameAvailable
                        ? "Username is available"
                        : "Username is already taken"}
                  </Text>
                ) : null}
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Bio
                  </Text>
                  <Text style={[styles.counter, { color: colors.textMuted }]}>
                    {form.bio.length}/50
                  </Text>
                </View>

                <TextInput
                  value={form.bio}
                  onChangeText={(value) =>
                    updateField("bio", value.slice(0, 50))
                  }
                  onFocus={() => setFocusedField("bio")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Tell people a little about yourself"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    styles.bioInput,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor:
                        focusedField === "bio" ? accentBg : colors.border,
                    },
                  ]}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  editable={!updateProfile.isPending}
                />
              </View>
            </View>
          </View>

          {/* Location Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              LOCATION
            </Text>

            <View style={styles.fields}>
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>City</Text>
                <TextInput
                  value={form.city}
                  onChangeText={(value) => updateField("city", value)}
                  onFocus={() => setFocusedField("city")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter your city"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor:
                        focusedField === "city" ? accentBg : colors.border,
                    },
                  ]}
                  returnKeyType="next"
                  editable={!updateProfile.isPending}
                />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Country
                </Text>
                <TextInput
                  value={form.country}
                  onChangeText={(value) => updateField("country", value)}
                  onFocus={() => setFocusedField("country")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter your country"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor:
                        focusedField === "country" ? accentBg : colors.border,
                    },
                  ]}
                  returnKeyType="done"
                  editable={!updateProfile.isPending}
                />
              </View>
            </View>
          </View>

          {/* Save Action */}
          <View style={styles.saveArea}>
            <Pressable
              onPress={handleSave}
              disabled={!canSave}
              style={({ pressed }) => [
                styles.saveButton,
                {
                  backgroundColor: accentBg,
                  opacity: !canSave ? 0.35 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {updateProfile.isPending ? (
                <View style={styles.buttonLoading}>
                  <ActivityIndicator size="small" color={accentFg} />
                  <Text style={[styles.saveButtonText, { color: accentFg }]}>
                    Saving...
                  </Text>
                </View>
              ) : (
                <Text style={[styles.saveButtonText, { color: accentFg }]}>
                  Save Changes
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  topBarSpacer: {
    width: 36,
  },
  keyboard: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  avatarWrapper: {
    position: "relative",
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
  },
  avatarFallback: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  cameraButton: {
    position: "absolute",
    right: -2,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  changePhoto: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "600",
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 14,
  },
  fields: {
    gap: 16,
  },
  field: {
    gap: 7,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  counter: {
    fontSize: 11,
    fontWeight: "500",
  },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 14,
    fontSize: 15,
  },
  inputWrapper: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
  },
  atPrefix: {
    paddingLeft: 14,
    fontSize: 15,
    fontWeight: "600",
  },
  inputWithStatus: {
    flex: 1,
    minHeight: 50,
    paddingLeft: 3,
    paddingRight: 8,
    fontSize: 15,
  },
  statusSlot: {
    width: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  bioInput: {
    minHeight: 92,
    paddingTop: 12,
    paddingBottom: 12,
  },
  usernameStatus: {
    fontSize: 12,
    fontWeight: "500",
  },
  saveArea: {
    paddingTop: 6,
  },
  saveButton: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  buttonLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
  },
  errorText: {
    fontSize: 14,
  },
  backButtonSmall: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  backButtonSmallText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
