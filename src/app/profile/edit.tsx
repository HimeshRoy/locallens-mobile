import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ToastAndroid,
} from "react-native";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import {
  Camera,
  Check,
  LoaderCircle,
} from "lucide-react-native";

import Navbar from "../../components/Navbar";
import { useMyProfile } from "../../hooks/useMyProfile";
import { useUpdateProfile } from "../../hooks/useUpdateProfile";
import { useCheckUsername } from "../../hooks/useCheckUsername";
import { useUploadAvatar } from "../../hooks/useUploadAvatar";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EditProfileScreen() {
  const router = useRouter();

  const { data, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();

  const profile = data?.data;

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    bio: "",
    city: "",
    country: "",
  });

  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) {
      return;
    }

    setForm({
      fullName: profile.fullName ?? "",
      username: profile.username ?? "",
      bio: profile.bio ?? "",
      city: profile.city ?? "",
      country: profile.country ?? "",
    });

    setPreview(profile.avatar ?? null);
  }, [profile]);

  const usernameChanged =
    form.username.trim() !== (profile?.username ?? "");

  const {
    data: usernameData,
    isLoading: checkingUsername,
  } = useCheckUsername(form.username);

  const usernameAvailable = usernameChanged
    ? usernameData?.data?.available
    : true;

  const hasProfileChanges =
    form.fullName !== (profile?.fullName ?? "") ||
    form.username !== (profile?.username ?? "") ||
    form.bio !== (profile?.bio ?? "") ||
    form.city !== (profile?.city ?? "") ||
    form.country !== (profile?.country ?? "");

  const updateField = (
    field:
      | "fullName"
      | "username"
      | "bio"
      | "city"
      | "country",
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleAvatarPress = async () => {
    if (uploadAvatar.isPending) {
      return;
    }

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

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        });

      if (
        result.canceled ||
        !result.assets ||
        result.assets.length === 0
      ) {
        return;
      }

      const asset = result.assets[0];
      const previousAvatar = preview;

      setPreview(asset.uri);

      try {
        await uploadAvatar.mutateAsync({
          uri: asset.uri,
          name:
            asset.fileName ??
            `avatar-${Date.now()}.jpg`,
          type:
            asset.mimeType ??
            "image/jpeg",
        });

        ToastAndroid.show(
          "Profile photo updated successfully.",
          ToastAndroid.SHORT,
        );
      } catch (error: any) {
        setPreview(previousAvatar);

        console.log(
          "Avatar Upload Error:",
          error.response?.data ?? error.message,
        );

        ToastAndroid.show(
          error.response?.data?.message ??
            "Unable to update your profile photo.",
          ToastAndroid.SHORT,
        );
      }
    } catch (error: any) {
      console.log(
        "Image Picker Error:",
        error.message,
      );

      ToastAndroid.show(
        "Unable to select a profile photo.",
        ToastAndroid.SHORT,
      );
    }
  };

  const handleSave = async () => {
    if (!profile) {
      return;
    }

    if (!form.fullName.trim()) {
      Alert.alert(
        "Full name required",
        "Please enter your full name.",
      );
      return;
    }

    if (!form.username.trim()) {
      Alert.alert(
        "Username required",
        "Please enter a username.",
      );
      return;
    }

    if (
      usernameChanged &&
      !checkingUsername &&
      usernameAvailable === false
    ) {
      Alert.alert(
        "Username unavailable",
        "Please choose another username.",
      );
      return;
    }

    if (checkingUsername) {
      return;
    }

    if (!hasProfileChanges) {
      router.back();
      return;
    }

    try {
      await updateProfile.mutateAsync({
        fullName: form.fullName.trim(),
        username: form.username.trim(),
        bio: form.bio.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
      });

      ToastAndroid.show(
        "Profile updated successfully.",
        ToastAndroid.SHORT,
      );

      router.back();
    } catch (error: any) {
      console.log(
        "Update Profile Error:",
        error.response?.data ?? error.message,
      );

      ToastAndroid.show(
        error.response?.data?.message ??
          "Unable to update your profile.",
        ToastAndroid.SHORT,
      );
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <View style={styles.loading}>
          <LoaderCircle
            size={28}
            color="#2563eb"
          />

          <Text style={styles.loadingText}>
            Loading profile...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <View style={styles.loading}>
          <Text style={styles.errorText}>
            Unable to load profile.
          </Text>

          <Pressable
            onPress={() => router.back()}
            style={styles.backButtonSmall}
          >
            <Text style={styles.backButtonSmallText}>
              Go Back
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Navbar />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>
                Edit Profile
              </Text>

              <Text style={styles.subtitle}>
                Update your personal information.
              </Text>
            </View>
          </View>

          <View style={styles.avatarSection}>
            <Pressable
              onPress={handleAvatarPress}
              disabled={uploadAvatar.isPending}
              style={styles.avatarWrapper}
            >
              <Image
                source={{
                  uri:
                    preview ??
                    "https://placehold.co/200x200/e4e4e7/71717a?text=User",
                }}
                style={styles.avatar}
              />

              <View style={styles.cameraButton}>
                {uploadAvatar.isPending ? (
                  <LoaderCircle
                    size={17}
                    color="#ffffff"
                  />
                ) : (
                  <Camera
                    size={17}
                    strokeWidth={2}
                    color="#ffffff"
                  />
                )}
              </View>
            </Pressable>

            <Pressable
              onPress={handleAvatarPress}
              disabled={uploadAvatar.isPending}
            >
              <Text
                style={[
                  styles.changePhoto,
                  uploadAvatar.isPending &&
                    styles.changePhotoDisabled,
                ]}
              >
                {uploadAvatar.isPending
                  ? "Uploading..."
                  : "Change Profile Photo"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Profile Information
            </Text>

            <View style={styles.fields}>
              <View style={styles.field}>
                <Text style={styles.label}>
                  Full Name
                </Text>

                <TextInput
                  value={form.fullName}
                  onChangeText={(value) =>
                    updateField(
                      "fullName",
                      value,
                    )
                  }
                  placeholder="Enter your full name"
                  placeholderTextColor="#a1a1aa"
                  style={styles.input}
                  returnKeyType="next"
                  editable={
                    !updateProfile.isPending
                  }
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>
                  Username
                </Text>

                <View style={styles.inputWrapper}>
                  <TextInput
                    value={form.username}
                    onChangeText={(value) =>
                      updateField(
                        "username",
                        value.toLowerCase(),
                      )
                    }
                    placeholder="Enter your username"
                    placeholderTextColor="#a1a1aa"
                    style={styles.inputWithStatus}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    editable={
                      !updateProfile.isPending
                    }
                  />

                  {!checkingUsername &&
                    form.username.length >= 3 &&
                    usernameAvailable &&
                    usernameChanged && (
                      <Check
                        size={18}
                        strokeWidth={2}
                        color="#16a34a"
                      />
                    )}
                </View>

                {usernameChanged &&
                form.username.length >= 3 ? (
                  <Text
                    style={[
                      styles.usernameStatus,
                      checkingUsername
                        ? styles.checking
                        : usernameAvailable
                          ? styles.available
                          : styles.unavailable,
                    ]}
                  >
                    {checkingUsername
                      ? "Checking username..."
                      : usernameAvailable
                        ? "Username available"
                        : "Username already taken"}
                  </Text>
                ) : null}
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>
                    Bio
                  </Text>

                  <Text style={styles.counter}>
                    {form.bio.length}/50
                  </Text>
                </View>

                <TextInput
                  value={form.bio}
                  onChangeText={(value) =>
                    updateField(
                      "bio",
                      value.slice(0, 50),
                    )
                  }
                  placeholder="Tell people a little about yourself"
                  placeholderTextColor="#a1a1aa"
                  style={[
                    styles.input,
                    styles.bioInput,
                  ]}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  editable={
                    !updateProfile.isPending
                  }
                />
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Location
            </Text>

            <View style={styles.fields}>
              <View style={styles.field}>
                <Text style={styles.label}>
                  City
                </Text>

                <TextInput
                  value={form.city}
                  onChangeText={(value) =>
                    updateField(
                      "city",
                      value,
                    )
                  }
                  placeholder="Enter your city"
                  placeholderTextColor="#a1a1aa"
                  style={styles.input}
                  returnKeyType="next"
                  editable={
                    !updateProfile.isPending
                  }
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>
                  Country
                </Text>

                <TextInput
                  value={form.country}
                  onChangeText={(value) =>
                    updateField(
                      "country",
                      value,
                    )
                  }
                  placeholder="Enter your country"
                  placeholderTextColor="#a1a1aa"
                  style={styles.input}
                  returnKeyType="done"
                  editable={
                    !updateProfile.isPending
                  }
                />
              </View>
            </View>
          </View>

          <View style={styles.saveArea}>
            <Pressable
              onPress={handleSave}
              disabled={
                !hasProfileChanges ||
                checkingUsername ||
                usernameAvailable === false ||
                updateProfile.isPending ||
                uploadAvatar.isPending
              }
              style={({ pressed }) => [
                styles.saveButton,
                (!hasProfileChanges ||
                  checkingUsername ||
                  usernameAvailable === false ||
                  updateProfile.isPending ||
                  uploadAvatar.isPending) &&
                  styles.saveButtonDisabled,
                pressed &&
                  hasProfileChanges &&
                  !updateProfile.isPending &&
                  !uploadAvatar.isPending &&
                  styles.saveButtonPressed,
              ]}
            >
              {updateProfile.isPending ? (
                <View style={styles.buttonLoading}>
                  <LoaderCircle
                    size={18}
                    color="#ffffff"
                  />

                  <Text style={styles.saveButtonText}>
                    Saving...
                  </Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.saveButtonText,
                    (!hasProfileChanges ||
                      checkingUsername ||
                      usernameAvailable === false ||
                      uploadAvatar.isPending) &&
                      styles.saveButtonTextDisabled,
                  ]}
                >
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
    backgroundColor: "#fafafa",
  },

  keyboard: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  content: {
    width: "100%",
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 40,
  },

  header: {
    marginBottom: 26,
  },

  headerText: {
    width: "100%",
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#18181b",
  },

  subtitle: {
    marginTop: 3,
    fontSize: 13,
    color: "#71717a",
  },

  avatarSection: {
    alignItems: "center",
    marginBottom: 28,
  },

  avatarWrapper: {
    position: "relative",
  },

  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "#e4e4e7",
    borderWidth: 4,
    borderColor: "#ffffff",
  },

  cameraButton: {
    position: "absolute",
    right: 0,
    bottom: 2,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: "#2563eb",
    borderWidth: 3,
    borderColor: "#fafafa",
  },

  changePhoto: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "600",
    color: "#2563eb",
  },

  changePhotoDisabled: {
    color: "#a1a1aa",
  },

  card: {
    marginBottom: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 22,
    backgroundColor: "#ffffff",
  },

  sectionTitle: {
    marginBottom: 20,
    fontSize: 17,
    fontWeight: "700",
    color: "#18181b",
  },

  fields: {
    gap: 18,
  },

  field: {
    width: "100%",
  },

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  label: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "600",
    color: "#27272a",
  },

  counter: {
    fontSize: 11,
    color: "#a1a1aa",
  },

  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#ffffff",
  },

  inputWithStatus: {
    flex: 1,
    minHeight: 48,
    fontSize: 14,
    color: "#18181b",
  },

  input: {
    width: "100%",
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    backgroundColor: "#ffffff",
    fontSize: 14,
    color: "#18181b",
  },

  bioInput: {
    minHeight: 96,
    paddingTop: 13,
    paddingBottom: 13,
  },

  usernameStatus: {
    marginTop: 7,
    marginLeft: 2,
    fontSize: 11,
    fontWeight: "500",
  },

  checking: {
    color: "#71717a",
  },

  available: {
    color: "#16a34a",
  },

  unavailable: {
    color: "#dc2626",
  },

  saveArea: {
    paddingTop: 4,
    paddingBottom: 30,
  },

  saveButton: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "#2563eb",
  },

  saveButtonDisabled: {
    backgroundColor: "#e4e4e7",
  },

  saveButtonPressed: {
    opacity: 0.85,
  },

  saveButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },

  saveButtonTextDisabled: {
    color: "#a1a1aa",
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
    color: "#71717a",
  },

  errorText: {
    fontSize: 14,
    color: "#71717a",
  },

  backButtonSmall: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#f4f4f5",
  },

  backButtonSmallText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#18181b",
  },
});