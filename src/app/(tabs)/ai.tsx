import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useEffect, useRef, useState } from "react";
import { Menu, Plus, Sparkles } from "lucide-react-native";

import AIMessage from "../../components/ai/AIMessage";
import AIThinking from "../../components/ai/AIThinking";
import AIInput from "../../components/ai/AIInput";
import AIRecommendedPlaces from "../../components/ai/AIRecommendedPlaces";
import ConversationSheet from "../../components/ai/ConversationSheet";

import { aiApi } from "../../api/ai.api";
import {
  conversationApi,
  type Conversation,
} from "../../api/conversation.api";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function AIScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<
    string | undefined
  >();

  const [selectedConversationId, setSelectedConversationId] =
    useState<string | undefined>();

  const [conversations, setConversations] = useState<
    Conversation[]
  >([]);

  const [message, setMessage] = useState("");
  const [recommendedPlaces, setRecommendedPlaces] = useState<any[]>(
    [],
  );

  const [isThinking, setIsThinking] = useState(false);
  const [conversationLoading, setConversationLoading] =
    useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  const flatListRef = useRef<FlatList>(null);

  const loadConversations = async () => {
    try {
      const response =
        await conversationApi.getConversations();

      setConversations(response?.data ?? []);
    } catch (error: any) {
      console.log(
        "Conversations Error:",
        error.response?.data ?? error.message,
      );
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (messages.length === 0) return;

    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd({
        animated: true,
      });
    }, 100);

    return () => clearTimeout(timer);
  }, [messages, isThinking]);

  const loadConversation = async (id: string) => {
    try {
      setConversationLoading(true);

      const response =
        await conversationApi.getConversation(id);

      const conversation = response?.data;

      if (!conversation) return;

      setSelectedConversationId(id);
      setConversationId(id);

      setMessages(
        (conversation.messages ?? []).map(
          (item: any) => ({
            id: item.id,
            role:
              item.role === "USER"
                ? "user"
                : "assistant",
            content: item.content,
          }),
        ),
      );

      setRecommendedPlaces([]);
      setSheetVisible(false);
    } catch (error: any) {
      console.log(
        "Conversation Error:",
        error.response?.data ?? error.message,
      );
    } finally {
      setConversationLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setConversationId(undefined);
    setSelectedConversationId(undefined);
    setRecommendedPlaces([]);
    setMessage("");
    setSheetVisible(false);
  };

  const sendMessage = async () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || isThinking) {
      return;
    }

    const userMessage = trimmedMessage;

    setMessages((previous) => [
      ...previous,
      {
        id: `user-${Date.now()}`,
        role: "user",
        content: userMessage,
      },
    ]);

    setMessage("");
    setIsThinking(true);
    setRecommendedPlaces([]);

    try {
      const response = await aiApi.chat(
        userMessage,
        conversationId,
      );

      const data = response?.data;

      if (!data) {
        throw new Error("Invalid AI response");
      }

      const newConversationId =
        data.conversationId;

      setConversationId(newConversationId);
      setSelectedConversationId(
        newConversationId,
      );

      setMessages((previous) => [
        ...previous,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.answer,
        },
      ]);

      setRecommendedPlaces(data.places ?? []);

      await loadConversations();
    } catch (error: any) {
      console.log(
        "AI Error:",
        error.response?.data ?? error.message,
      );

      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "Sorry, I couldn't process that request. Please try again.",
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const deleteConversation = async (id: string) => {
    try {
      await conversationApi.deleteConversation(id);

      if (selectedConversationId === id) {
        startNewChat();
      }

      await loadConversations();
    } catch (error: any) {
      console.log(
        "Delete Conversation Error:",
        error.response?.data ?? error.message,
      );
    }
  };

  const renderMessage = ({
    item,
  }: {
    item: ChatMessage;
  }) => {
    return (
      <AIMessage
        role={item.role}
        content={item.content}
      />
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : "height"
      }
      keyboardVerticalOffset={0}
    >

      <View style={styles.header}>
        <Pressable
          onPress={() => setSheetVisible(true)}
          style={styles.headerButton}
          hitSlop={8}
        >
          <Menu
            size={22}
            color="#27272a"
          />
        </Pressable>

        <View style={styles.titleContainer}>
          <Sparkles
            size={18}
            color="#2563eb"
            fill="#2563eb"
          />

          <Text style={styles.title}>
            LocalLens AI
          </Text>
        </View>

        <Pressable
          onPress={startNewChat}
          style={styles.headerButton}
          hitSlop={8}
        >
          <Plus
            size={22}
            color="#27272a"
          />
        </Pressable>
      </View>

      {conversationLoading ? (
        <View style={styles.loadingScreen}>
          <ActivityIndicator
            size="large"
            color="#2563eb"
          />

          <Text style={styles.loadingText}>
            Loading conversation...
          </Text>
        </View>
      ) : messages.length === 0 ? (
        <View style={styles.emptyArea}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={
              styles.emptyScrollContent
            }
          >
            <View style={styles.emptyContainer}>
              <View style={styles.aiIcon}>
                <Sparkles
                  size={32}
                  color="#2563eb"
                  fill="#2563eb"
                />
              </View>

              <Text style={styles.welcomeTitle}>
                Ask LocalLens AI
              </Text>

              <Text style={styles.welcomeText}>
                Ask me about restaurants, cafés,
                hotels, attractions, or hidden gems
                around you.
              </Text>

              <View style={styles.promptList}>
                {[
                  "Best cafés near me",
                  "Hidden gems near me",
                  "Quiet places to work",
                ].map((prompt) => (
                  <Pressable
                    key={prompt}
                    onPress={() => setMessage(prompt)}
                    style={styles.promptButton}
                  >
                    <Sparkles
                      size={16}
                      color="#2563eb"
                    />

                    <Text style={styles.promptText}>
                      {prompt}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          style={styles.chatList}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.messagesContent
          }
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          ListFooterComponent={
            <View>
              {isThinking && <AIThinking />}

              {!isThinking &&
                recommendedPlaces.length > 0 && (
                  <AIRecommendedPlaces
                    places={recommendedPlaces}
                  />
                )}
            </View>
          }
        />
      )}

      <View style={styles.inputWrapper}>
  <AIInput
    value={message}
    onChange={setMessage}
    onSend={sendMessage}
    disabled={isThinking}
  />
</View>

      <ConversationSheet
        visible={sheetVisible}
        conversations={conversations}
        activeConversationId={
          selectedConversationId
        }
        onClose={() => setSheetVisible(false)}
        onNewChat={startNewChat}
        onSelect={loadConversation}
        onDelete={deleteConversation}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },

  header: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },

  headerButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },

  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2563eb",
  },

  emptyArea: {
    flex: 1,
    minHeight: 0,
  },

  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },

  emptyContainer: {
    width: "100%",
    alignItems: "center",
  },

  aiIcon: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    backgroundColor: "#eff6ff",
    borderRadius: 34,
  },

  welcomeTitle: {
    fontSize: 25,
    fontWeight: "700",
    color: "#18181b",
    textAlign: "center",
  },

  welcomeText: {
    maxWidth: 350,
    marginTop: 10,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: "#71717a",
  },

  promptList: {
    width: "100%",
    maxWidth: 380,
    gap: 9,
    marginTop: 28,
  },

  promptButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 16,
  },

  promptText: {
    flex: 1,
    fontSize: 14,
    color: "#3f3f46",
  },

  chatList: {
    flex: 1,
  },

  messagesContent: {
  paddingHorizontal: 16,
  paddingTop: 18,
  paddingBottom: 100,
},

  inputWrapper: {
  paddingHorizontal: 12,
  paddingTop: 8,
  paddingBottom: 100,
  backgroundColor: "#f8fafc",
},

  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: "#71717a",
  },
});