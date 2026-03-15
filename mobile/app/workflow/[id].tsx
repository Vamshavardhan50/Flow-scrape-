import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useWorkflow } from "@/hooks/useWorkflows";
import { useExecutions } from "@/hooks/useExecution";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";
import { statusColor, timeAgo, formatDuration } from "@/utils/format";

export default function WorkflowDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: workflow, isLoading, refetch, isRefetching } = useWorkflow(id);
  const { data: execData, refetch: refetchExecs } = useExecutions(id, { limit: 20 });

  const handleRefresh = useCallback(() => {
    refetch();
    refetchExecs();
  }, [refetch, refetchExecs]);

  const renderItem = useCallback(
    ({ item, index }: { item: any; index: number }) => (
      <Animated.View entering={FadeInDown.delay(index * 40)}>
        <ExecHistoryRow
          exec={item}
          onPress={() => router.push(`/execution/${item.id}`)}
        />
      </Animated.View>
    ),
    [router],
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </Pressable>
        </View>
        <View style={styles.skeletonContainer}>
          <View style={styles.skeletonTitle} />
          <View style={styles.skeletonBody} />
          {Array.from({ length: 4 }).map((_, i) => (
            <View key={i} style={styles.skeletonRow} />
          ))}
        </View>
      </SafeAreaView>
    );
  }

  if (!workflow) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Workflow not found</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.backLink}>← Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const statusClr = statusColor(workflow.status);
  const lastRunClr = statusColor(workflow.lastRunStatus ?? "");
  const executions: any[] = execData?.executions ?? [];
  const total: number = execData?.total ?? 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          {workflow.name}
        </Text>
        <View style={[styles.topBadge, { backgroundColor: `${statusClr}22` }]}>
          <Text style={[styles.topBadgeText, { color: statusClr }]}>
            {workflow.status}
          </Text>
        </View>
      </View>

      <FlashList
        data={executions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        estimatedItemSize={100}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <>
            {/* Details card */}
            <Animated.View entering={FadeIn} style={styles.infoCard}>
              {workflow.description ? (
                <Text style={styles.desc}>{workflow.description}</Text>
              ) : null}

              <View style={styles.badges}>
                <MetaBadge icon="⚡" value={`${workflow.creditsCost} credits/run`} />
                {workflow.cron && (
                  <MetaBadge icon="📅" value="Scheduled" color={Colors.info} />
                )}
                {workflow.nextRunAt && (
                  <MetaBadge
                    icon="🕐"
                    value={`Next: ${timeAgo(workflow.nextRunAt)}`}
                    color={Colors.info}
                  />
                )}
              </View>

              {/* Web-only notice */}
              <View style={styles.webNotice}>
                <Text style={styles.webNoticeText}>
                  ✏️ Edit, publish & run workflows on the web dashboard
                </Text>
              </View>
            </Animated.View>

            {/* Stats row */}
            <Animated.View entering={FadeInDown.delay(100)} style={styles.statsRow}>
              <StatItem
                label="Total Runs"
                value={total}
                color={Colors.primary}
              />
              <View style={styles.statDivider} />
              <StatItem
                label="Last Status"
                value={workflow.lastRunStatus ?? "—"}
                color={lastRunClr}
              />
              <View style={styles.statDivider} />
              <StatItem
                label="Credits/Run"
                value={workflow.creditsCost}
                color={Colors.warning}
              />
            </Animated.View>

            <Text style={styles.sectionTitle}>
              Run History{total > 20 ? ` (showing latest 20 of ${total})` : ""}
            </Text>

            {executions.length === 0 && (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>🚀</Text>
                <Text style={styles.emptyText}>No runs yet</Text>
              </View>
            )}
          </>
        }
      />
    </SafeAreaView>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function MetaBadge({
  icon,
  value,
  color = Colors.textMuted,
}: {
  icon: string;
  value: string;
  color?: string;
}) {
  return (
    <View style={styles.metaBadge}>
      <Text style={styles.metaBadgeIcon}>{icon}</Text>
      <Text style={[styles.metaBadgeText, { color }]}>{value}</Text>
    </View>
  );
}

function StatItem({
  label,
  value,
  color,
}: {
  label: string;
  value: number | string;
  color: string;
}) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ExecHistoryRow({ exec, onPress }: { exec: any; onPress: () => void }) {
  const color = statusColor(exec.status);
  const isRunning = exec.status === "RUNNING";
  const phases: any[] = exec.phases ?? [];
  const done = phases.filter(
    (p) => p.status === "COMPLETED" || p.status === "FAILED",
  ).length;

  return (
    <Pressable
      style={({ pressed }) => [styles.execRow, pressed && { opacity: 0.75 }]}
      onPress={onPress}
    >
      {/* Status dot — pulse ring when RUNNING */}
      <View style={styles.execDotWrap}>
        <View style={[styles.execDot, { backgroundColor: color }]} />
        {isRunning && (
          <View style={[styles.execPulseRing, { borderColor: color }]} />
        )}
      </View>

      <View style={styles.execInfo}>
        <Text style={styles.execId}>Run #{exec.id.slice(-8)}</Text>
        <Text style={styles.execMeta}>
          {exec.trigger} · {timeAgo(exec.createdAt)}
          {phases.length > 0 ? ` · ${done}/${phases.length} phases` : ""}
          {exec.startedAt
            ? ` · ${formatDuration(exec.startedAt, exec.completedAt)}`
            : ""}
        </Text>

        {/* Phase progress bar */}
        {phases.length > 0 && (
          <View style={styles.phaseBar}>
            {phases.slice(0, 10).map((p) => (
              <View
                key={p.id}
                style={[
                  styles.phaseSegment,
                  { backgroundColor: statusColor(p.status) },
                ]}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.execRight}>
        <Text style={[styles.execStatus, { color }]}>{exec.status}</Text>
        <Text style={styles.execCredits}>⚡ {exec.creditsConsumed}</Text>
        <Ionicons
          name="chevron-forward"
          size={14}
          color={Colors.textMuted}
          style={{ marginTop: 2 }}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  topTitle: { ...Typography.h4, color: Colors.text, flex: 1 },
  topBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  topBadgeText: { ...Typography.micro },

  listContent: { padding: Spacing.base, paddingBottom: 32 },

  infoCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  desc: { ...Typography.body, color: Colors.textSecondary },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  metaBadgeIcon: { fontSize: 12 },
  metaBadgeText: { ...Typography.micro },
  webNotice: {
    backgroundColor: `${Colors.primary}15`,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  webNoticeText: { ...Typography.caption, color: Colors.primaryLight },

  statsRow: {
    flexDirection: "row",
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { ...Typography.h3 },
  statLabel: { ...Typography.micro, color: Colors.textMuted, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: Colors.border },

  sectionTitle: {
    ...Typography.h4,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },

  emptyCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  emptyIcon: { fontSize: 32 },
  emptyText: { ...Typography.body, color: Colors.textSecondary },

  execRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  execDotWrap: {
    width: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 3,
  },
  execDot: { width: 10, height: 10, borderRadius: 5 },
  execPulseRing: {
    position: "absolute",
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    opacity: 0.5,
  },
  execInfo: { flex: 1 },
  execId: { ...Typography.bodyMedium, color: Colors.text },
  execMeta: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  phaseBar: { flexDirection: "row", gap: 2, marginTop: Spacing.xs },
  phaseSegment: { flex: 1, height: 4, borderRadius: 2, maxWidth: 24 },
  execRight: { alignItems: "flex-end", gap: 2 },
  execStatus: { ...Typography.captionBold },
  execCredits: { ...Typography.micro, color: Colors.textMuted },

  skeletonContainer: { padding: Spacing.base, gap: Spacing.md },
  skeletonTitle: { height: 32, backgroundColor: Colors.bgCard, borderRadius: Radius.md },
  skeletonBody: { height: 160, backgroundColor: Colors.bgCard, borderRadius: Radius.xl },
  skeletonRow: {
    height: 80,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
  },

  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: Spacing.sm },
  errorText: { ...Typography.h4, color: Colors.error },
  backLink: { ...Typography.body, color: Colors.primary },
});
