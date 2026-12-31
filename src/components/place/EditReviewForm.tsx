import { Star } from "lucide-react-native";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useEffect, useState } from "react";

import type { Review } from "../../api/reviews.api";
import { useUpdateReview } from "../../hooks/useUpdateReview";

interface EditReviewFormProps {
  review: Review;
  onCancel: () => void;
  onSuccess: () => void;
}

export default function EditReviewForm({
  review,
  onCancel,
  onSuccess,
}: EditReviewFormProps) {
  const [rating, setRating] = useState(review.rating);
  const [comment, setComment] = useState(review.comment ?? "");

  const updateReview = useUpdateReview();

  useEffect(() => {
    setRating(review.rating);
    setComment(review.comment ?? "");
  }, [review]);

  const handleUpdate = () => {
    if (rating < 1 || updateReview.isPending) {
      return;
    }

    updateReview.mutate(
      {
        reviewId: review.id,
        payload: {
          rating,
          comment: comment.trim(),
        },
      },
      {
        onSuccess: () => {
          onSuccess();
        },
      },
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Edit your review</Text>

        <Pressable onPress={onCancel}>
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
      </View>

      <View style={styles.ratingContainer}>
        <Text style={styles.label}>Your rating</Text>

        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable key={value} onPress={() => setRating(value)} hitSlop={6}>
              <Star
                size={30}
                strokeWidth={1.8}
                color="#f59e0b"
                fill={value <= rating ? "#f59e0b" : "transparent"}
              />
            </Pressable>
          ))}
        </View>
      </View>

      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder="Share your experience..."
        placeholderTextColor="#a1a1aa"
        multiline
        textAlignVertical="top"
        maxLength={1000}
        style={styles.input}
      />

      {updateReview.isError && (
        <Text style={styles.error}>
          Unable to update your review. Please try again.
        </Text>
      )}

      <Pressable
        onPress={handleUpdate}
        disabled={rating < 1 || updateReview.isPending}
        style={[
          styles.updateButton,
          (rating < 1 || updateReview.isPending) && styles.disabledButton,
        ]}
      >
        <Text style={styles.updateButtonText}>
          {updateReview.isPending ? "Updating..." : "Update Review"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  title: {
    fontSize: 17,
    fontWeight: "700",
    color: "#18181b",
  },

  cancel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#71717a",
  },

  ratingContainer: {
    marginBottom: 16,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#52525b",
    marginBottom: 9,
  },

  stars: {
    flexDirection: "row",
    gap: 8,
  },

  input: {
    minHeight: 110,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 14,
    color: "#18181b",
    backgroundColor: "#fafafa",
  },

  error: {
    fontSize: 13,
    color: "#dc2626",
    marginTop: 10,
  },

  updateButton: {
    height: 46,
    borderRadius: 12,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },

  disabledButton: {
    opacity: 0.5,
  },

  updateButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
});
