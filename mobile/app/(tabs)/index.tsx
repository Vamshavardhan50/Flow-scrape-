import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useUser } from "@clerk/clerk-expo";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useDashboard } from "@/hooks/useDashboard";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";
import { statusColor, timeAgo, formatNumber } from "@/utils/format";
import type { ExecutionSummary, ScheduledWorkflow } from "@/types";

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useUser();
  const { data, isLoading, refetch, isRefetching } = useDashboard();

  const stats = data?.stats;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              Good {getTimeOfDay()},{" "}
              <Text style={styles.userName}>{user?.firstName ?? "there"}</Text>
            </Text>
            <Text style={styles.headerSub}>
              Here&apos;s what&apos;s happening today
            </Text>
          </View>
          <View style={styles.creditBadge}>
            <Text style={styles.creditText}>
              ⚡ {formatNumber(stats?.availableCredits ?? 0)}
            </Text>
          </View>
        </View>

        {/* Stats Grid */}
        <Animated.View
          entering={FadeInDown.delay(100)}
          style={styles.statsGrid}
        >
          <StatCard
            label="Workflows"
            value={stats?.totalWorkflows ?? 0}
            sub={`${stats?.publishedWorkflows ?? 0} active`}
            color={Colors.primary}
            loading={isLoading}
          />
          <StatCard
            label="This Month"
            value={stats?.monthExecutions ?? 0}
            sub="total runs"
            color={Colors.info}
            loading={isLoading}
          />
          <StatCard
            label="Success Rate"
            value={`${stats?.successRate ?? 0}%`}
            sub={`${stats?.failedCount ?? 0} failed`}
            color={Colors.success}
            loading={isLoading}
          />
          <StatCard
            label="Credits Used"
            value={formatNumber(stats?.totalCreditsUsed ?? 0)}
            sub="this month"
            color={Colors.warning}
            loading={isLoading}
          />
        </Animated.View>

        {/* Recent Executions */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <SectionHeader
            title="Recent Executions"
            onSeeAll={() => router.push("/workflows")}
          />
          {isLoading ? (
            <SkeletonList count={3} />
          ) : (data?.recentExecutions?.length ?? 0) === 0 ? (
            <EmptyCard
              icon="⚡"
              message="No executions yet — run a workflow to get started"
            />
          ) : (
            data!.recentExecutions.map((exec, i) => (
              <Animated.View
                key={exec.id}
                entering={FadeInDown.delay(250 + i * 60)}
              >
                <ExecutionRow
                  exec={exec}
                  onPress={() => router.push(`/execution/${exec.id}`)}
                />
              </Animated.View>
            ))
          )}
        </Animated.View>

        {/* Scheduled Workflows */}
        {(data?.scheduledWorkflows?.length ?? 0) > 0 && (
          <Animated.View entering={FadeInDown.delay(400)}>
            <SectionHeader title="Upcoming Schedules" />
            {data!.scheduledWorkflows.map((sw, i) => (
              <Animated.View
                key={sw.id}
                entering={FadeInDown.delay(450 + i * 50)}
              >
                <ScheduleRow
                  item={sw}
                  onPress={() => router.push(`/workflow/${sw.id}`)}
                />
              </Animated.View>
            ))}
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  color,
  loading,
}: {
  label: string;
  value: number | string;
  sub: string;
  color: string;
  loading: boolean;
}) {
  return (
    <View style={[styles.statCard, { borderTopColor: color }]}>
      {loading ? (
        <View style={styles.skeletonValue} />
      ) : (
        <Text style={[styles.statValue, { color }]}>{value}</Text>
      )}
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </View>
  );
}

function ExecutionRow({
  exec,
  onPress,
}: {
  exec: ExecutionSummary;
  onPress: () => void;
}) {
  const color = statusColor(exec.status);
  return (
    <Pressable
      style={({ pressed }) => [styles.execRow, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={[styles.statusDot, { backgroundColor: color }]} />
      <View style={styles.execInfo}>
        <Text style={styles.execName} numberOfLines={1}>
          {exec.workflowName ?? exec.workflowId}
        </Text>
        <Text style={styles.execMeta}>
          {exec.trigger} · {timeAgo(exec.createdAt)}
        </Text>
      </View>
      <View>
        <Text style={[styles.execStatus, { color }]}>{exec.status}</Text>
        <Text style={styles.execCredits}>⚡ {exec.creditsConsumed}</Text>
      </View>
    </Pressable>
  );
}

function ScheduleRow({
  item,
  onPress,
}: {
  item: ScheduledWorkflow;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.execRow, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.scheduleIcon}>🕐</Text>
      <View style={styles.execInfo}>
        <Text style={styles.execName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.execMeta}>Next: {timeAgo(item.nextRunAt)}</Text>
      </View>
      <Text style={styles.cronText}>{item.cron}</Text>
    </Pressable>
  );
}

function SectionHeader({
  title,
  onSeeAll,
}: {
  title: string;
  onSeeAll?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onSeeAll && (
        <Pressable onPress={onSeeAll}>
          <Text style={styles.seeAll}>See all</Text>
        </Pressable>
      )}
    </View>
  );
}

function EmptyCard({ icon, message }: { icon: string; message: string }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
    </View>
  );
}

function SkeletonList({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.skeletonRow} />
      ))}
    </>
  );
}

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, paddingBottom: 32 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  greeting: { ...Typography.h2, color: Colors.text },
  userName: { color: Colors.primaryLight },
  headerSub: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  creditBadge: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  creditText: { ...Typography.captionBold, color: Colors.warning },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    minWidth: "46%",
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderTopWidth: 3,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statValue: { ...Typography.h2, marginBottom: 2 },
  statLabel: { ...Typography.captionBold, color: Colors.text },
  statSub: { ...Typography.micro, color: Colors.textMuted, marginTop: 2 },
  skeletonValue: {
    height: 28,
    width: 60,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.sm,
    marginBottom: 6,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  sectionTitle: { ...Typography.h4, color: Colors.text },
  seeAll: { ...Typography.caption, color: Colors.primary },

  execRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: { opacity: 0.75 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  execInfo: { flex: 1 },
  execName: { ...Typography.bodyMedium, color: Colors.text },
  execMeta: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  execStatus: { ...Typography.captionBold, textAlign: "right" },
  execCredits: {
    ...Typography.micro,
    color: Colors.textMuted,
    textAlign: "right",
    marginTop: 2,
  },
  scheduleIcon: { fontSize: 20 },
  cronText: { ...Typography.micro, color: Colors.textMuted },

  emptyCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyIcon: { fontSize: 32 },
  emptyMessage: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  skeletonRow: {
    height: 64,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
  },
});
