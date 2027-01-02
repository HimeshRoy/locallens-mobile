import { useRouter } from "expo-router";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Lock,
  MapPinned,
  Shield,
  Star,
  XCircle,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-theme";
import { useCreateVerificationRequest } from "@/hooks/useCreateVerificationRequest";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useVerificationEligibility } from "@/hooks/useVerificationEligibility";

const BRAND_BLUE = "#1D4ED8";

type VerificationStatus = "NONE" | "PENDING" | "APPROVED" | "REJECTED";

const showFeedback = (message: string, title = "Notice") => {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(title, message);
  }
};

export default function VerificationScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const { data: profileData } = useMyProfile();
  const { data: eligibilityData, isLoading } = useVerificationEligibility();
  const createRequest = useCreateVerificationRequest();

  const profile = profileData?.data;
  const eligibility = eligibilityData?.data;

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const verificationStatus: VerificationStatus = profile?.isVerified
    ? "APPROVED"
    : eligibility?.alreadyApplied
      ? "PENDING"
      : "NONE";

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/profile/settings" as any);
    }
  };

  const handleApply = async () => {
    try {
      await createRequest.mutateAsync();
      showFeedback("Verification application submitted.", "Submitted");
    } catch (error: any) {
      console.log("Verification Error:", error.response?.data ?? error.message);
      showFeedback(
        error.response?.data?.message ??
          "Unable to submit verification request.",
        "Submission Failed",
      );
    }
  };

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {/* Top Bar */}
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
          onPress={handleBack}
          hitSlop={10}
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
        </Pressable>

        <Text style={[styles.topTitle, { color: colors.text }]}>
          Account Verification
        </Text>

        <View style={styles.topBarSpacer} />
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={accentBg} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading verification status...
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <VerificationStatusCard status={verificationStatus} />

          <VerificationRequirements eligibility={eligibility} />

          {verificationStatus === "NONE" &&
          eligibility?.eligible &&
          !eligibility?.alreadyApplied ? (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Apply for Verification
              </Text>
              <Text
                style={[styles.cardSubtitle, { color: colors.textSecondary }]}
              >
                You&apos;ve met the contribution requirements. Submit your
                application for review by the LocalLens moderation team.
              </Text>

              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.infoText, { color: colors.textSecondary }]}
                >
                  Your profile, approved places, and reviews will be reviewed
                  before a verification badge is granted.
                </Text>
              </View>

              <Pressable
                onPress={handleApply}
                disabled={createRequest.isPending}
                style={({ pressed }) => [
                  styles.applyButton,
                  {
                    backgroundColor: accentBg,
                    opacity: createRequest.isPending
                      ? 0.55
                      : pressed
                        ? 0.85
                        : 1,
                  },
                ]}
              >
                {createRequest.isPending ? (
                  <View style={styles.buttonLoading}>
                    <ActivityIndicator size="small" color={accentFg} />
                    <Text style={[styles.applyButtonText, { color: accentFg }]}>
                      Submitting...
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.applyButtonText, { color: accentFg }]}>
                    Apply for Verification
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function VerificationStatusCard({ status }: { status: VerificationStatus }) {
  const { colors, isDark } = useAppTheme();

  const config = {
    NONE: {
      title: "Become a Verified Contributor",
      description:
        "Contribute approved places and helpful reviews to unlock verification.",
      icon: Shield,
      iconColor: isDark ? "#FFFFFF" : BRAND_BLUE,
      tintBg: colors.surface,
      borderColor: colors.border,
    },
    PENDING: {
      title: "Application Under Review",
      description:
        "Your request has been received. Moderators are reviewing your contributions.",
      icon: Clock3,
      iconColor: colors.warning,
      tintBg: isDark ? "rgba(245, 158, 11, 0.12)" : "#FFFBEB",
      borderColor: isDark ? "rgba(245, 158, 11, 0.28)" : "#FDE68A",
    },
    APPROVED: {
      title: "Verified Contributor",
      description:
        "Your contributions have earned you a verified badge across LocalLens.",
      icon: BadgeCheck,
      iconColor: colors.success,
      tintBg: colors.successSubtle,
      borderColor: isDark ? "rgba(34, 197, 94, 0.3)" : "#BBF7D0",
    },
    REJECTED: {
      title: "Application Not Approved",
      description:
        "Your application wasn't approved this time. Keep contributing and apply again later.",
      icon: XCircle,
      iconColor: colors.danger,
      tintBg: colors.dangerSubtle,
      borderColor: isDark ? "rgba(239, 68, 68, 0.3)" : "#FECACA",
    },
  };

  const item = config[status];
  const Icon = item.icon;

  return (
    <View
      style={[
        styles.statusCard,
        {
          backgroundColor: item.tintBg,
          borderColor: item.borderColor,
        },
      ]}
    >
      <View
        style={[
          styles.statusIconWrap,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}
      >
        <Icon size={24} strokeWidth={2} color={item.iconColor} />
      </View>

      <View style={styles.statusContent}>
        <Text style={[styles.statusTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        <Text
          style={[styles.statusDescription, { color: colors.textSecondary }]}
        >
          {item.description}
        </Text>
      </View>
    </View>
  );
}

function VerificationRequirements({
  eligibility,
}: {
  eligibility?: {
    approvedPlaces: number;
    reviewsCount: number;
    requiredPlaces: number;
    requiredReviews: number;
    eligible: boolean;
  };
}) {
  const { colors, isDark } = useAppTheme();
  const primaryAccent = isDark ? "#FFFFFF" : BRAND_BLUE;

  const requiredPlaces = eligibility?.requiredPlaces ?? 50;
  const requiredReviews = eligibility?.requiredReviews ?? 100;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.cardTitle, { color: colors.text }]}>
        Eligibility & Criteria
      </Text>
      <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
        Verification recognizes contributors who consistently add accurate
        places and thoughtful reviews.
      </Text>

      {eligibility ? (
        <View style={styles.progressContainer}>
          <ProgressItem
            label="Approved Places"
            current={eligibility.approvedPlaces}
            required={eligibility.requiredPlaces}
            icon={MapPinned}
            accentColor={primaryAccent}
          />
          <ProgressItem
            label="Reviews"
            current={eligibility.reviewsCount}
            required={eligibility.requiredReviews}
            icon={Star}
            accentColor={colors.warning}
          />
        </View>
      ) : null}

      <View style={styles.requirementList}>
        <RequirementItem
          icon={MapPinned}
          iconColor={primaryAccent}
          title={`Add ${requiredPlaces} Approved Places`}
          description="Only places approved by the moderation team count toward verification."
        />
        <RequirementItem
          icon={Star}
          iconColor={colors.warning}
          title={`Write ${requiredReviews} Reviews`}
          description="Share genuine and helpful reviews with the community."
        />
        <RequirementItem
          icon={CheckCircle2}
          iconColor={colors.success}
          title="Community Quality Check"
          description="Moderators review your overall contribution quality before granting the badge."
        />
        <RequirementItem
          icon={Lock}
          iconColor={colors.textSecondary}
          title="One Active Request"
          description="You can have only one verification request under review at a time."
        />
      </View>
    </View>
  );
}

function ProgressItem({
  label,
  current,
  required,
  icon: Icon,
  accentColor,
}: {
  label: string;
  current: number;
  required: number;
  icon: typeof MapPinned;
  accentColor: string;
}) {
  const { colors } = useAppTheme();
  const percentage =
    required > 0 ? Math.min((current / required) * 100, 100) : 0;

  return (
    <View style={styles.progressItem}>
      <View style={styles.progressHeader}>
        <View style={styles.progressLabel}>
          <Icon size={15} strokeWidth={2} color={accentColor} />
          <Text style={[styles.progressTitle, { color: colors.text }]}>
            {label}
          </Text>
        </View>

        <Text style={[styles.progressValue, { color: colors.textSecondary }]}>
          {current} / {required}
        </Text>
      </View>

      <View
        style={[
          styles.progressTrack,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${percentage}%`,
              backgroundColor: accentColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

function RequirementItem({
  icon: Icon,
  iconColor,
  title,
  description,
}: {
  icon: typeof MapPinned;
  iconColor: string;
  title: string;
  description: string;
}) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.requirementItem,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.requirementIcon,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Icon size={18} strokeWidth={1.9} color={iconColor} />
      </View>

      <View style={styles.requirementContent}>
        <Text style={[styles.requirementTitle, { color: colors.text }]}>
          {title}
        </Text>
        <Text
          style={[styles.requirementDescription, { color: colors.textMuted }]}
        >
          {description}
        </Text>
      </View>
    </View>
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
  backBtn: {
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
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 40,
    gap: 16,
  },
  statusCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  statusContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 14,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  statusDescription: {
    marginTop: 4,
    fontSize: 12.5,
    lineHeight: 18,
  },
  card: {
    padding: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    marginTop: 5,
    fontSize: 12.5,
    lineHeight: 18,
  },
  progressContainer: {
    marginTop: 18,
    gap: 14,
  },
  progressItem: {
    gap: 7,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  progressValue: {
    fontSize: 12,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  progressTrack: {
    width: "100%",
    height: 8,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  requirementList: {
    marginTop: 18,
    gap: 10,
  },
  requirementItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  requirementIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  requirementContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
  },
  requirementTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  requirementDescription: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
  },
  infoBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
  },
  applyButton: {
    height: 50,
    marginTop: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  applyButtonText: {
    fontSize: 14.5,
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
});
