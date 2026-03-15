import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  Pressable,
  TextInput,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useState, useMemo, useCallback } from "react";
import Animated, { FadeIn } from "react-native-reanimated";
import { useWorkflows } from "@/hooks/useWorkflows";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";
import { statusColor, timeAgo } from "@/utils/format";
import type { Workflow } from "@/types";

export default function WorkflowsScreen() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");

  const { data, isLoading, refetch, isRefetching } = useWorkflows({
    status: filter === "ALL" ? undefined : filter,
  });

  const filtered = useMemo(() => {
    if (!data?.workflows) return [];
    if (!search.trim()) return data.workflows;
    const q = search.toLowerCase();
    return data.workflows.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.description?.toLowerCase().includes(q),
    );
  }, [data?.workflows, search]);

  const renderItem = useCallback(
    ({ item, index }: { item: Workflow; index: number }) => (
      <Animated.View entering={FadeIn.delay(index * 40)}>
        <WorkflowCard
          workflow={item}
          onPress={() => router.push(`/workflow/${item.id}`)}
        />
      </Animated.View>
    ),
    [router],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Workflows</Text>
        <Text style={styles.count}>{data?.total ?? 0} total</Text>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search workflows..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Text style={styles.clearIcon}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {(["ALL", "PUBLISHED", "DRAFT"] as const).map((f) => (
          <FilterPill
            key={f}
            label={f}
            active={filter === f}
            onPress={() => setFilter(f)}
          />
        ))}
      </View>

      {/* List */}
      {isLoading ? (
        <View style={styles.skeletonContainer}>
          {Array.from({ length: 5 }).map((_, i) => (
            <View key={i} style={styles.skeletonCard} />
          ))}
        </View>
      ) : (
        <FlashList
          data={filtered}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          estimatedItemSize={110}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTitle}>No workflows found</Text>
              <Text style={styles.emptyBody}>
                Create workflows on the web dashboard to see them here
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

// ─── WorkflowCard — read-only monitoring card ─────────────────────────────────

function WorkflowCard({
  workflow,
  onPress,
}: {
  workflow: Workflow;
  onPress: () => void;
}) {
  const statusClr = statusColor(workflow.status);
  const lastRunClr = statusColor(workflow.lastRunStatus ?? "");

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      {/* Left accent strip — colour = workflow publish status */}
      <View style={[styles.cardAccent, { backgroundColor: statusClr }]} />

      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={styles.cardName} numberOfLines={1}>
            {workflow.name}
          </Text>
          <View
            style={[styles.statusBadge, { backgroundColor: `${statusClr}22` }]}
          >
            <Text style={[styles.statusText, { color: statusClr }]}>
              {workflow.status}
            </Text>
          </View>
        </View>

        {workflow.description ? (
          <Text style={styles.cardDesc} numberOfLines={1}>
            {workflow.description}
          </Text>
        ) : null}

        <View style={styles.cardMeta}>
          <Text style={styles.metaText}>⚡ {workflow.creditsCost} credits</Text>
          {workflow.lastRunAt && (
            <Text style={styles.metaText}>
              Last:{" "}
              <Text style={{ color: lastRunClr }}>
                {workflow.lastRunStatus}
              </Text>{" "}
              · {timeAgo(workflow.lastRunAt)}
            </Text>
          )}
          {workflow.cron && (
            <Text style={[styles.metaText, { color: Colors.info }]}>
              📅 Scheduled
            </Text>
          )}
        </View>
      </View>

      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

function FilterPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.pill, active && styles.pillActive]}
      onPress={onPress}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  title: { ...Typography.h2, color: Colors.text },
  count: { ...Typography.caption, color: Colors.textMuted },

  searchRow: { paddingHorizontal: Spacing.base, marginBottom: Spacing.sm },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 44,
    gap: Spacing.sm,
  },
  searchIcon: { fontSize: 14 },
  searchInput: { flex: 1, color: Colors.text, ...Typography.body },
  clearIcon: { fontSize: 12, color: Colors.textMuted, padding: 4 },

  filterRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.base,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  pill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { ...Typography.captionBold, color: Colors.textMuted },
  pillTextActive: { color: Colors.white },

  listContent: { padding: Spacing.base, paddingTop: 0 },

  card: {
    flexDirection: "row",
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
    overflow: "hidden",
    alignItems: "center",
  },
  cardPressed: { opacity: 0.8 },
  cardAccent: { width: 4, alignSelf: "stretch" },
  cardBody: { flex: 1, padding: Spacing.md },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  cardName: { ...Typography.h4, color: Colors.text, flex: 1, marginRight: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.full },
  statusText: { ...Typography.micro },
  cardDesc: { ...Typography.caption, color: Colors.textSecondary, marginBottom: 6 },
  cardMeta: { flexDirection: "row", gap: Spacing.md, flexWrap: "wrap" },
  metaText: { ...Typography.micro, color: Colors.textMuted },
  chevron: { fontSize: 22, color: Colors.textMuted, paddingHorizontal: Spacing.md },

  skeletonContainer: { padding: Spacing.base },
  skeletonCard: {
    height: 100,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
  },

  emptyContainer: { alignItems: "center", paddingTop: 80, gap: Spacing.sm },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { ...Typography.h3, color: Colors.text },
  emptyBody: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
  },
});
