import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown, Layout } from "react-native-reanimated";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  type MobileNotification,
} from "@/api/notifications";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";
import { timeAgo } from "@/utils/format";

const TYPE_CONFIG: Record<
  string,
  { icon: string; color: string; bg: string }
> = {
  success: { icon: "checkmark-circle", color: "#4ade80", bg: "#052e16" },
  error: { icon: "close-circle", color: "#f87171", bg: "#3b0a0a" },
  warning: { icon: "warning", color: "#fbbf24", bg: "#2d1a00" },
  info: { icon: "information-circle", color: "#60a5fa", bg: "#0c1a3b" },
};

function NotificationItem({
  item,
  onRead,
  onDelete,
  index,
}: {
  item: MobileNotification;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
  index: number;
}) {
  const cfg = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.info;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 50).springify()}
      layout={Layout.springify()}
    >
      <Pressable
        style={[styles.card, !item.read && styles.cardUnread]}
        onPress={() => !item.read && onRead(item.id)}
      >
        {/* Unread indicator */}
        {!item.read && <View style={styles.unreadDot} />}

        {/* Icon */}
        <View style={[styles.iconWrap, { backgroundColor: cfg.bg }]}>
          <Ionicons
            name={cfg.icon as never}
            size={20}
            color={cfg.color}
          />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.message} numberOfLines={2}>
            {item.message}
          </Text>
          <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
        </View>

        {/* Delete */}
        <Pressable
          style={styles.deleteBtn}
          onPress={() => onDelete(item.id)}
          hitSlop={8}
        >
          <Ionicons name="trash-outline" size={16} color={Colors.textMuted} />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

export default function NotificationsScreen() {
  const qc = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["mobile-notifications", unreadOnly],
    queryFn: () => fetchNotifications(unreadOnly),
    staleTime: 15_000,
  });

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["mobile-notifications"] }),
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["mobile-notifications"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNotification,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["mobile-notifications"] }),
  });

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert("Delete notification", "Remove this notification?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMutation.mutate(id),
        },
      ]);
    },
    [deleteMutation],
  );

  const unreadCount = data?.filter((n: MobileNotification) => !n.read).length ?? 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={styles.headerSub}>{unreadCount} unread</Text>
          )}
        </View>
        {unreadCount > 0 && (
          <Pressable
            style={styles.readAllBtn}
            onPress={() => readAllMutation.mutate()}
            disabled={readAllMutation.isPending}
          >
            <Ionicons
              name="checkmark-done-outline"
              size={16}
              color={Colors.primary}
            />
            <Text style={styles.readAllText}>Mark all read</Text>
          </Pressable>
        )}
      </View>

      {/* Filter pill */}
      <View style={styles.filterRow}>
        {(["All", "Unread"] as const).map((label) => {
          const active = label === "Unread" ? unreadOnly : !unreadOnly;
          return (
            <Pressable
              key={label}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => setUnreadOnly(label === "Unread")}
            >
              <Text
                style={[styles.pillText, active && styles.pillTextActive]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* List */}
      <FlatList
        data={data ?? []}
        keyExtractor={(n: MobileNotification) => n.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
        renderItem={({ item, index }: { item: MobileNotification; index: number }) => (
          <NotificationItem
            item={item}
            index={index}
            onRead={(id) => readMutation.mutate(id)}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="notifications-off-outline"
              size={40}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyText}>
              {isLoading
                ? "Loading…"
                : unreadOnly
                ? "No unread notifications"
                : "No notifications yet"}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.text,
  },
  headerSub: { fontSize: Typography.micro.fontSize, color: Colors.textMuted, marginTop: 2 },
  readAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.bgCard,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  readAllText: { fontSize: Typography.micro.fontSize, color: Colors.primary, fontWeight: "600" },

  filterRow: {
    flexDirection: "row",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: Typography.caption.fontSize, color: Colors.textMuted, fontWeight: "500" },
  pillTextActive: { color: "#ffffff" },

  list: { paddingHorizontal: Spacing.md, paddingBottom: 40, gap: Spacing.sm },

  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    position: "relative",
  },
  cardUnread: { borderColor: Colors.primary + "60" },
  unreadDot: {
    position: "absolute",
    top: 12,
    left: 10,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  content: { flex: 1, paddingLeft: 8 },
  title: { fontSize: Typography.body.fontSize, fontWeight: "700", color: Colors.text },
  message: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 18,
  },
  time: { fontSize: Typography.micro.fontSize, color: Colors.textMuted, marginTop: 4 },
  deleteBtn: { paddingLeft: 4, paddingTop: 2 },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: { fontSize: Typography.body.fontSize, color: Colors.textMuted },
});
