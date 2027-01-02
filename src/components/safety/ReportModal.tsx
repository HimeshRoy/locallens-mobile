import { Check, Flag, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  safetyApi,
  type ReportReason,
  type ReportTargetType,
} from "@/api/safety.api";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

const REPORT_REASONS: {
  key: ReportReason;
  label: string;
  description: string;
}[] = [
  {
    key: "SPAM",
    label: "Spam or self-promotion",
    description: "Unwanted ads, bots, or repetitive content",
  },
  {
    key: "HARASSMENT",
    label: "Harassment or hate speech",
    description: "Abusive, threatening, or discriminatory behavior",
  },
  {
    key: "INAPPROPRIATE_CONTENT",
    label: "Inappropriate or explicit content",
    description: "Nudity, graphic violence, or unsafe material",
  },
  {
    key: "FAKE_OR_MISLEADING",
    label: "Fake or misleading information",
    description: "Impersonation, scam, or fake place/review",
  },
  {
    key: "CHILD_SAFETY",
    label: "Child safety concern",
    description: "Child sexual abuse or exploitation (CSAE)",
  },
  {
    key: "OTHER",
    label: "Something else",
    description: "Other violation of LocalLens community guidelines",
  },
];

interface ReportModalProps {
  visible: boolean;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel?: string;
  onClose: () => void;
}

export default function ReportModal({
  visible,
  targetType,
  targetId,
  targetLabel,
  onClose,
}: ReportModalProps) {
  const { colors, isDark } = useAppTheme();

  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(
    null,
  );
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  useEffect(() => {
    if (visible) {
      setSelectedReason(null);
      setDetails("");
      setSubmitting(false);
    }
  }, [visible, targetId]);

  const handleSubmit = async () => {
    if (!selectedReason || !targetId || submitting) return;

    try {
      setSubmitting(true);
      const res = await safetyApi.submitReport({
        targetType,
        targetId,
        reason: selectedReason,
        ...(details.trim() ? { details: details.trim() } : {}),
      });

      onClose();
      Alert.alert(
        "Report Submitted",
        res?.message ?? "Thank you. Our team will review this report.",
      );
    } catch (error: any) {
      Alert.alert(
        "Could Not Submit",
        error?.response?.data?.message ?? "Please try again in a moment.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const titleSubject =
    targetType === "USER"
      ? "User"
      : targetType === "PLACE"
        ? "Place"
        : targetType === "REVIEW"
          ? "Review"
          : "Message";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={styles.headerLeft}>
            <Flag size={17} strokeWidth={2.2} color={colors.text} />
            <Text style={[styles.title, { color: colors.text }]}>
              Report {titleSubject}
            </Text>
          </View>

          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={[
              styles.closeBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <X size={18} strokeWidth={2.2} color={colors.text} />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {targetLabel
                ? `Why are you reporting ${targetLabel}? Your report is confidential.`
                : "Select a reason below. Your report is confidential."}
            </Text>

            <View style={styles.reasonList}>
              {REPORT_REASONS.map((item) => {
                const isSelected = selectedReason === item.key;

                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setSelectedReason(item.key)}
                    style={[
                      styles.reasonCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isSelected ? accentBg : colors.border,
                        borderWidth: isSelected
                          ? 1.5
                          : StyleSheet.hairlineWidth,
                      },
                    ]}
                  >
                    <View style={styles.reasonTextWrap}>
                      <Text
                        style={[styles.reasonLabel, { color: colors.text }]}
                      >
                        {item.label}
                      </Text>
                      <Text
                        style={[styles.reasonDesc, { color: colors.textMuted }]}
                      >
                        {item.description}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.radio,
                        {
                          borderColor: isSelected ? accentBg : colors.border,
                          backgroundColor: isSelected
                            ? accentBg
                            : "transparent",
                        },
                      ]}
                    >
                      {isSelected ? (
                        <Check size={13} strokeWidth={2.8} color={accentFg} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.inputLabel, { color: colors.text }]}>
              Additional details (optional)
            </Text>
            <TextInput
              value={details}
              onChangeText={setDetails}
              placeholder="Share any extra context that helps us review..."
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={500}
              textAlignVertical="top"
              style={[
                styles.detailsInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                backgroundColor: colors.background,
                borderTopColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={handleSubmit}
              disabled={!selectedReason || submitting}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: accentBg,
                  opacity:
                    !selectedReason || submitting ? 0.45 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={accentFg} />
              ) : (
                <Text style={[styles.submitText, { color: accentFg }]}>
                  Submit Report
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  header: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: { fontSize: 16.5, fontWeight: "800", letterSpacing: -0.3 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 14,
  },
  reasonList: {
    gap: 9,
  },
  reasonCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 13,
    borderRadius: 14,
    gap: 12,
  },
  reasonTextWrap: {
    flex: 1,
    gap: 2,
  },
  reasonLabel: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  reasonDesc: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  inputLabel: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 13.5,
    fontWeight: "700",
  },
  detailsInput: {
    minHeight: 92,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  submitBtn: {
    height: 46,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
