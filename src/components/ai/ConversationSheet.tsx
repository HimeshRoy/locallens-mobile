import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react-native";
import type { Conversation } from "../../api/conversation.api";

interface ConversationSheetProps {
  visible: boolean;
  conversations: Conversation[];
  activeConversationId?: string;
  onClose: () => void;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

const ConversationSheet = ({
  visible,
  conversations,
  activeConversationId,
  onClose,
  onNewChat,
  onSelect,
  onDelete,
}: ConversationSheetProps) => {
  const groupConversations = () => {
    const today: Conversation[] = [];
    const yesterday: Conversation[] = [];
    const older: Conversation[] = [];

    const now = new Date();

    conversations.forEach((conversation) => {
      const date = new Date(conversation.updatedAt);

      const diff = Math.floor(
        (now.getTime() - date.getTime()) /
          (1000 * 60 * 60 * 24),
      );

      if (diff === 0) {
        today.push(conversation);
      } else if (diff === 1) {
        yesterday.push(conversation);
      } else {
        older.push(conversation);
      }
    });

    return {
      today,
      yesterday,
      older,
    };
  };

  const grouped = groupConversations();

  const sections = [
    {
      title: "Today",
      items: grouped.today,
    },
    {
      title: "Yesterday",
      items: grouped.yesterday,
    },
    {
      title: "Older",
      items: grouped.older,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <View style={styles.logoContainer}>
                <Sparkles
                  size={17}
                  color="#2563eb"
                  fill="#2563eb"
                />
              </View>

              <Text style={styles.title}>
                LocalLens AI
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              hitSlop={10}
            >
              <X
                size={21}
                color="#52525b"
              />
            </Pressable>
          </View>

          <Pressable
            onPress={onNewChat}
            style={styles.newChatButton}
          >
            <Plus
              size={19}
              color="#ffffff"
            />

            <Text style={styles.newChatText}>
              New Chat
            </Text>
          </Pressable>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
          >
            {sections.map(
              (section) =>
                section.items.length > 0 && (
                  <View
                    key={section.title}
                    style={styles.section}
                  >
                    <Text style={styles.sectionTitle}>
                      {section.title}
                    </Text>

                    {section.items.map(
                      (conversation) => {
                        const active =
                          activeConversationId ===
                          conversation.id;

                        return (
                          <View
                            key={conversation.id}
                            style={[
                              styles.conversation,
                              active &&
                                styles.activeConversation,
                            ]}
                          >
                            <Pressable
                              onPress={() =>
                                onSelect(
                                  conversation.id,
                                )
                              }
                              style={styles.conversationButton}
                            >
                              <MessageSquare
                                size={18}
                                color={
                                  active
                                    ? "#2563eb"
                                    : "#71717a"
                                }
                              />

                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.conversationTitle,
                                  active &&
                                    styles.activeConversationTitle,
                                ]}
                              >
                                {conversation.title}
                              </Text>
                            </Pressable>

                            <Pressable
                              onPress={() =>
                                onDelete(
                                  conversation.id,
                                )
                              }
                              style={
                                styles.deleteButton
                              }
                              hitSlop={8}
                            >
                              <Trash2
                                size={17}
                                color="#71717a"
                              />
                            </Pressable>
                          </View>
                        );
                      },
                    )}
                  </View>
                ),
            )}

            {conversations.length === 0 && (
              <View style={styles.empty}>
                <MessageSquare
                  size={42}
                  color="#d4d4d8"
                />

                <Text style={styles.emptyTitle}>
                  No conversations yet
                </Text>

                <Text style={styles.emptyText}>
                  Start a new chat with LocalLens AI.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default ConversationSheet;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },

  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },

  sheet: {
    maxHeight: "85%",
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 30,
  },

  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    marginBottom: 16,
    backgroundColor: "#d4d4d8",
    borderRadius: 999,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  logoContainer: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 17,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2563eb",
  },

  closeButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f4f5",
    borderRadius: 19,
  },

  newChatButton: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 22,
    backgroundColor: "#2563eb",
    borderRadius: 16,
  },

  newChatText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#ffffff",
  },

  list: {
    paddingBottom: 20,
  },

  section: {
    marginBottom: 18,
  },

  sectionTitle: {
    marginBottom: 8,
    paddingHorizontal: 4,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#a1a1aa",
    textTransform: "uppercase",
  },

  conversation: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    borderRadius: 14,
  },

  activeConversation: {
    backgroundColor: "#eff6ff",
  },

  conversationButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 13,
  },

  conversationTitle: {
    flex: 1,
    fontSize: 14,
    color: "#3f3f46",
  },

  activeConversationTitle: {
    fontWeight: "600",
    color: "#2563eb",
  },

  deleteButton: {
    padding: 10,
    marginRight: 3,
  },

  empty: {
    alignItems: "center",
    paddingVertical: 50,
  },

  emptyTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "600",
    color: "#3f3f46",
  },

  emptyText: {
    marginTop: 5,
    fontSize: 13,
    color: "#71717a",
    textAlign: "center",
  },
});