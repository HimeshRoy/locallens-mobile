import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Lock,
  MapPinned,
  Shield,
  Star,
  XCircle,
} from "lucide-react-native";

import Navbar from "../../../components/Navbar";
import BottomNavigation from "../../../components/BottomNavigation";
import { useMyProfile } from "../../../hooks/useMyProfile";
import { useVerificationEligibility } from "../../../hooks/useVerificationEligibility";
import { useCreateVerificationRequest } from "../../../hooks/useCreateVerificationRequest";
import { SafeAreaView } from "react-native-safe-area-context";

type VerificationStatus =
  | "NONE"
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export default function VerificationScreen() {
  const router = useRouter();

  const { data: profileData } = useMyProfile();

  const {
    data: eligibilityData,
    isLoading,
  } = useVerificationEligibility();

  const createRequest = useCreateVerificationRequest();

  const profile = profileData?.data;
  const eligibility = eligibilityData?.data;

  const verificationStatus: VerificationStatus = profile?.isVerified
    ? "APPROVED"
    : eligibility?.alreadyApplied
      ? "PENDING"
      : "NONE";

  const handleApply = async () => {
    try {
      await createRequest.mutateAsync();

      ToastAndroid.show(
        "Verification application submitted.",
        ToastAndroid.SHORT,
      );
    } catch (error: any) {
      console.log(
        "Verification Error:",
        error.response?.data ?? error.message,
      );

      ToastAndroid.show(
        error.response?.data?.message ??
          "Unable to submit verification request.",
        ToastAndroid.SHORT,
      );
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <Navbar />

        <View style={styles.loading}>
          <ActivityIndicator
            size="large"
            color="#2563eb"
          />

          <Text style={styles.loadingText}>
            Loading verification...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Navbar />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>
              Account Verification
            </Text>

            <Text style={styles.subtitle}>
              Become a verified LocalLens contributor.
            </Text>
          </View>
        </View>

        <VerificationStatusCard
          status={verificationStatus}
        />

        <VerificationRequirements
          eligibility={eligibility}
        />

        {verificationStatus === "NONE" &&
          eligibility?.eligible &&
          !eligibility?.alreadyApplied && (
            <View style={styles.applyCard}>
              <Text style={styles.applyTitle}>
                Apply for Verification
              </Text>

              <Text style={styles.applyDescription}>
                You've met the contribution requirements.
                Submit your application for review by the
                LocalLens moderation team.
              </Text>

              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  Your profile, approved places, and reviews
                  will be reviewed before a verification badge
                  is granted.
                </Text>
              </View>

              <Pressable
                onPress={handleApply}
                disabled={createRequest.isPending}
                style={[
                  styles.applyButton,
                  createRequest.isPending &&
                    styles.applyButtonDisabled,
                ]}
              >
                {createRequest.isPending ? (
                  <View style={styles.buttonLoading}>
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />

                    <Text style={styles.applyButtonText}>
                      Submitting...
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.applyButtonText}>
                    Apply for Verification
                  </Text>
                )}
              </Pressable>
            </View>
          )}
      </ScrollView>

      <BottomNavigation />
    </SafeAreaView>
  );
}

function VerificationStatusCard({
  status,
}: {
  status: VerificationStatus;
}) {
  const config = {
    NONE: {
      title: "Become a Verified Contributor",
      description:
        "Contribute more approved places and reviews to become eligible for verification.",
      icon: Shield,
      iconColor: "#52525b",
      background: "#f4f4f5",
    },

    PENDING: {
      title: "Application Under Review",
      description:
        "Your verification request has been received. Our moderators are reviewing your contributions.",
      icon: Clock3,
      iconColor: "#d97706",
      background: "#fef3c7",
    },

    APPROVED: {
      title: "Verified Contributor",
      description:
        "Congratulations! Your contributions have earned you a verified badge.",
      icon: BadgeCheck,
      iconColor: "#16a34a",
      background: "#dcfce7",
    },

    REJECTED: {
      title: "Application Rejected",
      description:
        "Your application wasn't approved this time. Continue contributing and apply again later.",
      icon: XCircle,
      iconColor: "#dc2626",
      background: "#fee2e2",
    },
  };

  const item = config[status];
  const Icon = item.icon;

  return (
    <View
      style={[
        styles.statusCard,
        {
          backgroundColor: item.background,
        },
      ]}
    >
      <View style={styles.statusIcon}>
        <Icon
          size={34}
          strokeWidth={1.8}
          color={item.iconColor}
        />
      </View>

      <View style={styles.statusContent}>
        <Text style={styles.statusTitle}>
          {item.title}
        </Text>

        <Text style={styles.statusDescription}>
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
  return (
    <View style={styles.requirementsCard}>
      <Text style={styles.requirementsTitle}>
        Become a Verified Local Contributor
      </Text>

      <Text style={styles.requirementsDescription}>
        Verification is awarded to contributors who
        consistently add valuable places and reviews to the
        LocalLens community.
      </Text>

      {eligibility && (
        <View style={styles.progressContainer}>
          <ProgressItem
            label="Approved Places"
            current={eligibility.approvedPlaces}
            required={eligibility.requiredPlaces}
            icon={MapPinned}
            iconColor="#2563eb"
          />

          <ProgressItem
            label="Reviews"
            current={eligibility.reviewsCount}
            required={eligibility.requiredReviews}
            icon={Star}
            iconColor="#d97706"
          />
        </View>
      )}

      <View style={styles.requirementList}>
        <RequirementItem
          icon={MapPinned}
          iconColor="#2563eb"
          title="Add 50 Approved Places"
          description="Only places approved by the moderation team count toward verification."
        />

        <RequirementItem
          icon={Star}
          iconColor="#d97706"
          title="Write 100 Reviews"
          description="Share genuine and helpful reviews with the community."
        />

        <RequirementItem
          icon={CheckCircle2}
          iconColor="#16a34a"
          title="Community Quality Check"
          description="Our moderators review your overall contribution quality before granting the verified badge."
        />

        <RequirementItem
          icon={Lock}
          iconColor="#9333ea"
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
  iconColor,
}: {
  label: string;
  current: number;
  required: number;
  icon: any;
  iconColor: string;
}) {
  const percentage =
    required > 0
      ? Math.min((current / required) * 100, 100)
      : 0;

  return (
    <View style={styles.progressItem}>
      <View style={styles.progressHeader}>
        <View style={styles.progressLabel}>
          <Icon
            size={17}
            strokeWidth={1.8}
            color={iconColor}
          />

          <Text style={styles.progressTitle}>
            {label}
          </Text>
        </View>

        <Text style={styles.progressValue}>
          {current} / {required}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${percentage}%`,
              backgroundColor: iconColor,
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
  icon: any;
  iconColor: string;
  title: string;
  description: string;
}) {
  return (
    <SafeAreaView style={styles.requirementItem}>
      <View style={styles.requirementIcon}>
        <Icon
          size={27}
          strokeWidth={1.8}
          color={iconColor}
        />
      </View>

      <View style={styles.requirementContent}>
        <Text style={styles.requirementTitle}>
          {title}
        </Text>

        <Text style={styles.requirementDescription}>
          {description}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#fafafa",
  },

  scroll: {
    flex: 1,
  },

  content: {
    width: "100%",
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 120,
  },

  header: {
    marginBottom: 22,
  },

  headerText: {
    width: "100%",
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#18181b",
  },

  subtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#71717a",
  },

  statusCard: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 18,
    borderRadius: 22,
    marginBottom: 16,
  },

  statusIcon: {
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.65)",
  },

  statusContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 14,
  },

  statusTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#18181b",
  },

  statusDescription: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 18,
    color: "#52525b",
  },

  requirementsCard: {
    width: "100%",
    padding: 18,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 22,
    backgroundColor: "#ffffff",
    marginBottom: 16,
  },

  requirementsTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  requirementsDescription: {
    marginTop: 7,
    fontSize: 12,
    lineHeight: 19,
    color: "#71717a",
  },

  progressContainer: {
    marginTop: 24,
  },

  progressItem: {
    marginBottom: 20,
  },

  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  progressLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  progressTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#27272a",
  },

  progressValue: {
    fontSize: 12,
    fontWeight: "600",
    color: "#52525b",
  },

  progressTrack: {
    width: "100%",
    height: 9,
    overflow: "hidden",
    borderRadius: 5,
    backgroundColor: "#e4e4e7",
  },

  progressFill: {
    height: "100%",
    borderRadius: 5,
  },

  requirementList: {
    marginTop: 4,
  },

  requirementItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 12,
    padding: 15,
    borderRadius: 17,
    backgroundColor: "#fafafa",
  },

  requirementIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#ffffff",
  },

  requirementContent: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
  },

  requirementTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
  },

  requirementDescription: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 17,
    color: "#71717a",
  },

  applyCard: {
    width: "100%",
    padding: 18,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 22,
    backgroundColor: "#ffffff",
    marginBottom: 20,
  },

  applyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#18181b",
  },

  applyDescription: {
    marginTop: 7,
    fontSize: 12,
    lineHeight: 19,
    color: "#71717a",
  },

  infoBox: {
    marginTop: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#dbeafe",
    borderRadius: 15,
    backgroundColor: "#eff6ff",
  },

  infoText: {
    fontSize: 12,
    lineHeight: 18,
    color: "#1d4ed8",
  },

  applyButton: {
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: "#2563eb",
  },

  applyButtonDisabled: {
    opacity: 0.55,
  },

  applyButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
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
});