import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useDashboard } from "@/hooks/useDashboard";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";
import { formatNumber } from "@/utils/format";

export default function AnalyticsScreen() {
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
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.subtitle}>This month&apos;s overview</Text>

        {/* Success Rate Ring */}
        <Animated.View entering={FadeInDown.delay(100)} style={styles.ringCard}>
          <View style={styles.ringContainer}>
            <ProgressRing
              percent={stats?.successRate ?? 0}
              color={Colors.success}
              size={120}
            />
            <View style={styles.ringCenter}>
              <Text style={styles.ringValue}>
                {isLoading ? "…" : `${stats?.successRate ?? 0}%`}
              </Text>
              <Text style={styles.ringLabel}>Success</Text>
            </View>
          </View>
          <View style={styles.ringLegend}>
            <LegendRow
              color={Colors.success}
              label="Successful"
              value={stats?.successCount ?? 0}
            />
            <LegendRow
              color={Colors.error}
              label="Failed"
              value={stats?.failedCount ?? 0}
            />
            <LegendRow
              color={Colors.info}
              label="Total Runs"
              value={stats?.monthExecutions ?? 0}
            />
          </View>
        </Animated.View>

        {/* Breakdown Cards */}
        <Animated.View entering={FadeInDown.delay(200)} style={styles.row}>
          <MetricCard
            icon="⚡"
            label="Credits Available"
            value={formatNumber(stats?.availableCredits ?? 0)}
            color={Colors.warning}
            loading={isLoading}
          />
          <MetricCard
            icon="🔥"
            label="Credits Used"
            value={formatNumber(stats?.totalCreditsUsed ?? 0)}
            color={Colors.error}
            loading={isLoading}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)} style={styles.row}>
          <MetricCard
            icon="📦"
            label="Total Workflows"
            value={stats?.totalWorkflows ?? 0}
            color={Colors.primary}
            loading={isLoading}
          />
          <MetricCard
            icon="✅"
            label="Published"
            value={stats?.publishedWorkflows ?? 0}
            color={Colors.success}
            loading={isLoading}
          />
        </Animated.View>

        {/* Bar chart — manual implementation */}
        {data && (
          <Animated.View
            entering={FadeInDown.delay(400)}
            style={styles.barCard}
          >
            <Text style={styles.barTitle}>Execution Breakdown</Text>
            <ExecutionBar
              success={stats?.successCount ?? 0}
              failed={stats?.failedCount ?? 0}
              total={stats?.monthExecutions ?? 0}
            />
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function MetricCard({
  icon,
  label,
  value,
  color,
  loading,
}: {
  icon: string;
  label: string;
  value: number | string;
  color: string;
  loading: boolean;
}) {
  return (
    <View style={[styles.metricCard, { borderLeftColor: color }]}>
      <Text style={styles.metricIcon}>{icon}</Text>
      {loading ? (
        <View style={styles.skeletonVal} />
      ) : (
        <Text style={[styles.metricValue, { color }]}>{value}</Text>
      )}
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function LegendRow({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number;
}) {
  return (
    <View style={styles.legendRow}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
      <Text style={[styles.legendValue, { color }]}>{value}</Text>
    </View>
  );
}

function ProgressRing({
  percent,
  color,
  size,
}: {
  percent: number;
  color: string;
  size: number;
}) {
  // Simple circular progress using border trick
  const angle = (percent / 100) * 360;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 8,
        borderColor: Colors.bgElevated,
        justifyContent: "center",
        alignItems: "center",
        position: "relative",
      }}
    >
      <View
        style={{
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 8,
          borderColor: "transparent",
          borderTopColor: color,
          borderRightColor: percent > 25 ? color : "transparent",
          borderBottomColor: percent > 50 ? color : "transparent",
          borderLeftColor: percent > 75 ? color : "transparent",
          transform: [{ rotate: "-90deg" }],
        }}
      />
    </View>
  );
}

function ExecutionBar({
  success,
  failed,
  total,
}: {
  success: number;
  failed: number;
  total: number;
}) {
  if (total === 0) {
    return <Text style={styles.barEmpty}>No executions this month yet</Text>;
  }
  const successPct = (success / total) * 100;
  const failedPct = (failed / total) * 100;

  return (
    <View style={styles.barWrapper}>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            { width: `${successPct}%`, backgroundColor: Colors.success },
          ]}
        />
        <View
          style={[
            styles.barFill,
            { width: `${failedPct}%`, backgroundColor: Colors.error },
          ]}
        />
      </View>
      <View style={styles.barLabels}>
        <Text style={[styles.barLabel, { color: Colors.success }]}>
          {success} success
        </Text>
        <Text style={[styles.barLabel, { color: Colors.error }]}>
          {failed} failed
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, paddingBottom: 32 },

  title: { ...Typography.h2, color: Colors.text },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
  },

  ringCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xl,
  },
  ringContainer: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
  },
  ringValue: { ...Typography.h3, color: Colors.text },
  ringLabel: { ...Typography.micro, color: Colors.textMuted },
  ringLegend: { flex: 1, gap: Spacing.sm },
  legendRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { ...Typography.caption, color: Colors.textSecondary, flex: 1 },
  legendValue: { ...Typography.captionBold },

  row: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  metricCard: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    gap: 4,
  },
  metricIcon: { fontSize: 20 },
  metricValue: { ...Typography.h3 },
  metricLabel: { ...Typography.caption, color: Colors.textSecondary },
  skeletonVal: {
    height: 24,
    width: 48,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.sm,
  },

  barCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  barTitle: { ...Typography.h4, color: Colors.text, marginBottom: Spacing.md },
  barWrapper: { gap: Spacing.sm },
  barTrack: {
    flexDirection: "row",
    height: 12,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgElevated,
    overflow: "hidden",
  },
  barFill: { height: "100%" },
  barLabels: { flexDirection: "row", justifyContent: "space-between" },
  barLabel: { ...Typography.captionBold },
  barEmpty: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: "center",
  },
});
