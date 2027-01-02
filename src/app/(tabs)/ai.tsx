import {
  Coffee,
  Compass,
  History,
  Laptop,
  Sparkles,
  SquarePen,
  Utensils,
} from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  type KeyboardEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { aiApi } from "@/api/ai.api";
import { conversationApi, type Conversation } from "@/api/conversation.api";
import AIInput from "@/components/ai/AIInput";
import AIMessage from "@/components/ai/AIMessage";
import AIThinking from "@/components/ai/AIThinking";
import ConversationSheet from "@/components/ai/ConversationSheet";
import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  places?: any[];
  isError?: boolean;
  retryPrompt?: string;
}

const STARTER_PROMPTS = [
  {
    icon: Coffee,
    title: "Best cafés",
    subtitle: "Coffee & cozy spots",
    prompt: "Best cafés near me",
  },
  {
    icon: Compass,
    title: "Hidden gems",
    subtitle: "Underrated local finds",
    prompt: "Hidden gems near me",
  },
  {
    icon: Laptop,
    title: "Work spots",
    subtitle: "Quiet & calm ambience",
    prompt: "Quiet places to work",
  },
  {
    icon: Utensils,
    title: "Dinner picks",
    subtitle: "Top rated for tonight",
    prompt: "Best dinner spots near me",
  },
];

export default function AIScreen() {
  const { colors, isDark } = useAppTheme();
  const { width } = useWindowDimensions();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | undefined
  >();
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [message, setMessage] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [androidKeyboardLift, setAndroidKeyboardLift] = useState(0);

  const rootRef = useRef<View>(null);
  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const starterCardWidth = Math.floor((width - 32 - 10) / 2);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConversationId),
    [conversations, selectedConversationId],
  );

  // Exact keyboard lift on Android (works under both adjustResize and edge-to-edge overlay)
  useEffect(() => {
    if (Platform.OS !== "android") return;

    const handleShow = (event: KeyboardEvent) => {
      const kbHeight = event.endCoordinates?.height ?? 0;
      const kbScreenY = event.endCoordinates?.screenY ?? 0;
      const windowHeight = Dimensions.get("window").height;
      const keyboardTopY = kbScreenY > 0 ? kbScreenY : windowHeight - kbHeight;

      requestAnimationFrame(() => {
        rootRef.current?.measureInWindow((_x, y, _w, h) => {
          if (!h) {
            setAndroidKeyboardLift(kbHeight);
            return;
          }
          const rootBottomY = y + h;
          const overlap = Math.max(0, Math.round(rootBottomY - keyboardTopY));
          setAndroidKeyboardLift(overlap);
        });
      });
    };

    const handleHide = () => {
      setAndroidKeyboardLift(0);
    };

    const showSub = Keyboard.addListener("keyboardDidShow", handleShow);
    const hideSub = Keyboard.addListener("keyboardDidHide", handleHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const loadConversations = async () => {
    try {
      const response = await conversationApi.getConversations();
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
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 90);

    return () => clearTimeout(timer);
  }, [messages, isThinking, androidKeyboardLift]);

  const loadConversation = async (id: string) => {
    try {
      setConversationLoading(true);
      const response = await conversationApi.getConversation(id);
      const conversation = response?.data;

      if (!conversation) return;

      setSelectedConversationId(id);
      setConversationId(id);
      setMessages(
        (conversation.messages ?? []).map((item: any) => ({
          id: item.id,
          role: item.role === "USER" ? "user" : "assistant",
          content: item.content,
          places: Array.isArray(item.places) ? item.places : undefined,
        })),
      );
      setSheetVisible(false);
    } catch (error: any) {
      console.log("Conversation Error:", error.response?.data ?? error.message);
    } finally {
      setConversationLoading(false);
    }
  };

  const startNewChat = () => {
    Keyboard.dismiss();
    setMessages([]);
    setConversationId(undefined);
    setSelectedConversationId(undefined);
    setMessage("");
    setSheetVisible(false);
  };

  const sendMessage = async (overrideText?: string) => {
    const trimmedMessage = (overrideText ?? message).trim();
    if (!trimmedMessage || isThinking) return;

    Keyboard.dismiss();

    setMessages((prev) => [
      ...prev.filter((m) => !m.isError),
      {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmedMessage,
      },
    ]);

    if (!overrideText) {
      setMessage("");
    }
    setIsThinking(true);

    try {
      const response = await aiApi.chat(trimmedMessage, conversationId);
      const data = response?.data;

      if (!data) {
        throw new Error("Invalid AI response");
      }

      const newConversationId = data.conversationId;
      setConversationId(newConversationId);
      setSelectedConversationId(newConversationId);

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.answer,
          places: Array.isArray(data.places) ? data.places : [],
        },
      ]);

      await loadConversations();
    } catch (error: any) {
      console.log("AI Error:", error.response?.data ?? error.message);

      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "Couldn't process that request right now. Check your connection and try again.",
          isError: true,
          retryPrompt: trimmedMessage,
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

  const handleOpenHistory = () => {
    Keyboard.dismiss();
    setSheetVisible(true);
  };

  return (
    <View
      ref={rootRef}
      collapsable={false}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0}
      >
        {/* Compact Action Strip (avoids duplicating the top LocalLens navbar) */}
        <View
          style={[
            styles.subBar,
            {
              backgroundColor: colors.background,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={handleOpenHistory}
            hitSlop={8}
            accessibilityLabel="Open conversation history"
            style={({ pressed }) => [
              styles.subPill,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <History size={14} strokeWidth={2.2} color={colors.icon} />
            <Text style={[styles.subPillText, { color: colors.text }]}>
              Chats
              {conversations.length > 0 ? ` (${conversations.length})` : ""}
            </Text>
          </Pressable>

          {activeConversation?.title ? (
            <Text
              numberOfLines={1}
              style={[styles.activeChatTitle, { color: colors.textMuted }]}
            >
              {activeConversation.title}
            </Text>
          ) : (
            <View style={styles.flex} />
          )}

          <Pressable
            onPress={startNewChat}
            hitSlop={8}
            accessibilityLabel="Start new chat"
            style={({ pressed }) => [
              styles.subPill,
              {
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <SquarePen size={14} strokeWidth={2.2} color={accentBg} />
            <Text style={[styles.subPillText, { color: colors.text }]}>
              New
            </Text>
          </Pressable>
        </View>

        {/* Main Content */}
        {conversationLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={accentBg} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              Loading conversation...
            </Text>
          </View>
        ) : messages.length === 0 ? (
          <ScrollView
            style={styles.flex}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.emptyContent}
          >
            <View style={styles.heroBlock}>
              <View
                style={[
                  styles.heroEmblem,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Sparkles size={24} strokeWidth={2} color={accentBg} />
              </View>

              <Text style={[styles.heroTitle, { color: colors.text }]}>
                Where to next?
              </Text>
              <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
                Ask about cafés, food, weekend spots, or hidden gems around you.
              </Text>
            </View>

            <View style={styles.starterSection}>
              <Text style={[styles.starterLabel, { color: colors.textMuted }]}>
                TRY ASKING
              </Text>

              <View style={styles.starterGrid}>
                {STARTER_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Pressable
                      key={item.title}
                      onPress={() => sendMessage(item.prompt)}
                      disabled={isThinking}
                      style={({ pressed }) => [
                        styles.starterTile,
                        {
                          width: starterCardWidth,
                          backgroundColor: pressed
                            ? colors.surfacePressed
                            : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.starterIconBox,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Icon size={17} strokeWidth={2.1} color={accentBg} />
                      </View>

                      <Text
                        numberOfLines={1}
                        style={[styles.starterTitle, { color: colors.text }]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.starterSub, { color: colors.textMuted }]}
                      >
                        {item.subtitle}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        ) : (
          <FlatList
            ref={flatListRef}
            style={styles.flex}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <AIMessage
                role={item.role}
                content={item.content}
                places={item.places}
                isError={item.isError}
                onRetry={
                  item.retryPrompt
                    ? () => sendMessage(item.retryPrompt)
                    : undefined
                }
              />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.chatContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            ListFooterComponent={isThinking ? <AIThinking /> : null}
          />
        )}

        {/* Composer Dock */}
        <View
          style={[
            styles.composerWrap,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              paddingBottom:
                androidKeyboardLift > 0 ? androidKeyboardLift + 10 : 12,
            },
          ]}
        >
          <AIInput
            value={message}
            onChange={setMessage}
            onSend={() => sendMessage()}
            disabled={isThinking}
          />
        </View>
      </KeyboardAvoidingView>

      <ConversationSheet
        visible={sheetVisible}
        conversations={conversations}
        activeConversationId={selectedConversationId}
        onClose={() => setSheetVisible(false)}
        onNewChat={startNewChat}
        onSelect={loadConversation}
        onDelete={deleteConversation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  subBar: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  subPill: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  subPillText: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: -0.1,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  activeChatTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 12.5,
    fontWeight: "600",
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 18,
  },
  heroBlock: {
    alignItems: "center",
    paddingHorizontal: 12,
    marginBottom: 24,
  },
  heroEmblem: {
    width: 54,
    height: 54,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  heroTitle: {
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.7,
    textAlign: "center",
  },
  heroSub: {
    marginTop: 6,
    maxWidth: 300,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  starterSection: {
    gap: 10,
  },
  starterLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.3,
    marginLeft: 2,
  },
  starterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  starterTile: {
    padding: 13,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 5,
  },
  starterIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  starterTitle: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  starterSub: {
    fontSize: 11.5,
  },
  chatContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  composerWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
