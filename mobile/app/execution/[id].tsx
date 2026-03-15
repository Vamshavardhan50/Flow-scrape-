import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  useSharedValue,
  useEffect,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useExecution } from "@/hooks/useExecution";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";
import { statusColor, formatDuration, timeAgo } from "@/utils/format";
import type { ExecutionPhase, ExecutionLog } from "@/types";

export default function ExecutionViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: execution, isLoading } = useExecution(id);
  const [selectedPhase, setSelectedPhase] = useState<string | null>(null);

  const isRunning =
    execution?.status === "RUNNING" || execution?.status === "PENDING";

  const selectedPhaseData = execution?.phases?.find(
    (p) => p.id === selectedPhase,
  );

  // Pulse animation for RUNNING badge
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (isRunning) {
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.3, { duration: 700 }),
          withTiming(1, { duration: 700 }),
        ),
        -1,
        false,
      );
    } else {
      opacity.value = 1;
    }
  }, [isRunning]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  if (isLoading || !execution) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </Pressable>
          <Text style={styles.topTitle}>Execution</Text>
        </View>
        <View style={styles.loadingContainer}>
          {Array.from({ length: 4 }).map((_, i) => (
            <View key={i} style={styles.skeletonPhase} />
          ))}
        </View>
      </SafeAreaView>
    );
  }

  const statusClr = statusColor(execution.status);
  const phases = execution.phases ?? [];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          Run #{id.slice(-8)}
        </Text>
        <Animated.View
          style={[
            styles.statusBadge,
            { backgroundColor: `${statusClr}22` },
            isRunning && pulseStyle,
          ]}
        >
          <View style={[styles.statusDot, { backgroundColor: statusClr }]} />
          <Text style={[styles.statusText, { color: statusClr }]}>
            {execution.status}
          </Text>
        </Animated.View>
      </View>

      {/* Summary Row */}
      <Animated.View entering={FadeIn} style={styles.summaryRow}>
        <SummaryItem
          label="Duration"
          value={formatDuration(execution.startedAt, execution.completedAt)}
          icon="⏱"
        />
        <SummaryItem
          label="Credits"
          value={`⚡ ${execution.creditsConsumed}`}
          icon="💳"
        />
        <SummaryItem label="Trigger" value={execution.trigger} icon="🔓" />
        <SummaryItem
          label="Phases"
          value={`${phases.filter((p) => p.status === "COMPLETED").length}/${phases.length}`}
          icon="📦"
        />
      </Animated.View>

      {/* Split: Phase List + Detail */}
      <View style={styles.body}>
        {/* Phase List */}
        <View style={styles.phaseList}>
          <Text style={styles.sectionTitle}>Phases</Text>
          <FlatList
            data={phases}
            keyExtractor={(p) => p.id}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.delay(index * 50)}>
                <PhaseRow
                  phase={item}
                  selected={selectedPhase === item.id}
                  onPress={() =>
                    setSelectedPhase(selectedPhase === item.id ? null : item.id)
                  }
                />
              </Animated.View>
            )}
          />
        </View>

        {/* Phase Detail */}
        <View style={styles.phaseDetail}>
          {selectedPhaseData ? (
            <PhaseDetail phase={selectedPhaseData} />
          ) : (
            <View style={styles.noSelection}>
              <Text style={styles.noSelectionIcon}>👆</Text>
              <Text style={styles.noSelectionText}>
                Tap a phase to see details & logs
              </Text>
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function SummaryItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryIcon}>{icon}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function PhaseRow({
  phase,
  selected,
  onPress,
}: {
  phase: ExecutionPhase;
  selected: boolean;
  onPress: () => void;
}) {
  const color = statusColor(phase.status);
  const isRunning = phase.status === "RUNNING";

  // Pulse for running phases
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (isRunning) {
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.4, { duration: 600 }),
          withTiming(1, { duration: 600 }),
        ),
        -1,
        false,
      );
    }
  }, [isRunning]);
  const animStyle = useAnimatedStyle(() => ({
    opacity: isRunning ? opacity.value : 1,
  }));

  return (
    <Pressable
      style={[styles.phaseRow, selected && styles.phaseRowSelected]}
      onPress={onPress}
    >
      <Animated.View
        style={[styles.phaseDot, { backgroundColor: color }, animStyle]}
      />
      <View style={styles.phaseInfo}>
        <Text style={styles.phaseName} numberOfLines={1}>
          {phase.number}. {phase.name}
        </Text>
        <Text style={[styles.phaseStatus, { color }]}>{phase.status}</Text>
      </View>
      {phase.creditsConsumed != null && (
        <Text style={styles.phaseCredits}>⚡{phase.creditsConsumed}</Text>
      )}
    </Pressable>
  );
}

function PhaseDetail({ phase }: { phase: ExecutionPhase }) {
  const color = statusColor(phase.status);

  return (
    <ScrollView
      style={styles.detailScroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.detailHeader}>
        <Text style={styles.detailName}>{phase.name}</Text>
        <View style={[styles.detailBadge, { backgroundColor: `${color}22` }]}>
          <Text style={[styles.detailBadgeText, { color }]}>
            {phase.status}
          </Text>
        </View>
      </View>

      <View style={styles.detailMeta}>
        {phase.startedAt && (
          <DetailMetaRow label="Started" value={timeAgo(phase.startedAt)} />
        )}
        {phase.completedAt && (
          <DetailMetaRow
            label="Duration"
            value={formatDuration(phase.startedAt, phase.completedAt)}
          />
        )}
        {phase.creditsConsumed != null && (
          <DetailMetaRow
            label="Credits used"
            value={`⚡ ${phase.creditsConsumed}`}
          />
        )}
      </View>

      {/* Logs */}
      {phase.logs && phase.logs.length > 0 && (
        <View style={styles.logsContainer}>
          <Text style={styles.logsTitle}>Logs</Text>
          {phase.logs.map((log, i) => (
            <LogRow key={log.id} log={log} index={i} />
          ))}
        </View>
      )}

      {(!phase.logs || phase.logs.length === 0) &&
        phase.status !== "RUNNING" && (
          <Text style={styles.noLogs}>No logs for this phase</Text>
        )}
    </ScrollView>
  );
}

function DetailMetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function LogRow({ log, index }: { log: ExecutionLog; index: number }) {
  const isError = log.logLevel === "error";
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 30)}
      style={[styles.logRow, isError && styles.logRowError]}
    >
      <Text style={isError ? styles.logIconError : styles.logIconInfo}>
        {isError ? "✕" : "›"}
      </Text>
      <Text style={[styles.logMessage, isError && { color: Colors.error }]}>
        {log.message}
      </Text>
    </Animated.View>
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
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { ...Typography.micro },

  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.sm,
    gap: 2,
  },
  summaryIcon: { fontSize: 16 },
  summaryValue: { ...Typography.captionBold, color: Colors.text },
  summaryLabel: { ...Typography.micro, color: Colors.textMuted },

  body: { flex: 1, flexDirection: "row" },

  phaseList: {
    width: 140,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    paddingHorizontal: Spacing.xs,
    paddingTop: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: Radius.md,
    gap: Spacing.xs,
    marginBottom: 2,
  },
  phaseRowSelected: { backgroundColor: Colors.bgCard },
  phaseDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  phaseInfo: { flex: 1 },
  phaseName: { ...Typography.micro, color: Colors.text },
  phaseStatus: { ...Typography.micro },
  phaseCredits: { ...Typography.micro, color: Colors.textMuted },

  phaseDetail: { flex: 1, paddingHorizontal: Spacing.sm },
  detailScroll: { flex: 1 },
  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  detailName: { ...Typography.h4, color: Colors.text, flex: 1 },
  detailBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  detailBadgeText: { ...Typography.micro },

  detailMeta: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  metaLabel: { ...Typography.caption, color: Colors.textMuted },
  metaValue: { ...Typography.captionBold, color: Colors.text },

  logsContainer: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  logsTitle: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: Spacing.xs,
  },
  logRow: {
    flexDirection: "row",
    gap: Spacing.xs,
    paddingVertical: 3,
  },
  logRowError: {
    backgroundColor: `${Colors.error}11`,
    borderRadius: 4,
    paddingHorizontal: 4,
  },
  logIconInfo: { ...Typography.micro, color: Colors.textMuted, width: 12 },
  logIconError: { ...Typography.micro, color: Colors.error, width: 12 },
  logMessage: {
    ...Typography.micro,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },

  noSelection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  noSelectionIcon: { fontSize: 32 },
  noSelectionText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: "center",
  },

  noLogs: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: "center",
    marginTop: Spacing.md,
  },

  loadingContainer: { padding: Spacing.base, gap: Spacing.sm },
  skeletonPhase: {
    height: 64,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
  },
});
