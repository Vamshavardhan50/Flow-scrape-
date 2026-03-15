import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ViewStyle,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";

// ─── StatusBadge ─────────────────────────────────────────────────────────────

type Status =
  | "COMPLETED"
  | "FAILED"
  | "RUNNING"
  | "PENDING"
  | "PAUSED"
  | "SCHEDULED"
  | string;

const STATUS_STYLE: Record<
  string,
  { bg: string; text: string; dot: string; label: string }
> = {
  COMPLETED: {
    bg: "#052e16",
    text: "#4ade80",
    dot: "#22c55e",
    label: "Completed",
  },
  FAILED: { bg: "#3b0a0a", text: "#f87171", dot: "#ef4444", label: "Failed" },
  RUNNING: {
    bg: "#0c1a3b",
    text: "#60a5fa",
    dot: "#3b82f6",
    label: "Running",
  },
  PENDING: {
    bg: "#2d1a00",
    text: "#fbbf24",
    dot: "#f59e0b",
    label: "Pending",
  },
  PAUSED: { bg: "#1e1e2e", text: "#94a3b8", dot: "#64748b", label: "Paused" },
  SCHEDULED: {
    bg: "#1e0a3b",
    text: "#c084fc",
    dot: "#a855f7",
    label: "Scheduled",
  },
};

const FALLBACK_STATUS = {
  bg: "#1e1e2e",
  text: "#94a3b8",
  dot: "#64748b",
  label: "Unknown",
};

interface StatusBadgeProps {
  status: Status;
  showDot?: boolean;
  style?: ViewStyle;
}

export function StatusBadge({
  status,
  showDot = true,
  style,
}: StatusBadgeProps) {
  const cfg = STATUS_STYLE[status] ?? FALLBACK_STATUS;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: cfg.bg },
        style,
      ]}
    >
      {showDot && (
        <View
          style={[
            styles.dot,
            { backgroundColor: cfg.dot },
          ]}
        />
      )}
      <Text style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

// ─── MetricCard ──────────────────────────────────────────────────────────────

interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  accent?: "blue" | "emerald" | "violet" | "amber" | "rose";
  style?: ViewStyle;
}

const ACCENT_BG: Record<string, string> = {
  blue: "#0c1a3b",
  emerald: "#052e16",
  violet: "#1e0a3b",
  amber: "#2d1a00",
  rose: "#2d0a1a",
};

const ACCENT_TEXT: Record<string, string> = {
  blue: "#60a5fa",
  emerald: "#4ade80",
  violet: "#c084fc",
  amber: "#fbbf24",
  rose: "#fb7185",
};

export function MetricCard({
  title,
  value,
  icon,
  accent = "blue",
  style,
}: MetricCardProps) {
  return (
    <Animated.View
      entering={FadeIn.duration(400)}
      style={[styles.metricCard, style]}
    >
      <View style={styles.metricRow}>
        <View style={styles.metricTextBlock}>
          <Text style={styles.metricTitle}>{title}</Text>
          <Text style={styles.metricValue}>
            {typeof value === "number"
              ? Intl.NumberFormat("en-US").format(value)
              : value}
          </Text>
        </View>
        {icon && (
          <View
            style={[
              styles.metricIcon,
              { backgroundColor: ACCENT_BG[accent] ?? ACCENT_BG.blue },
            ]}
          >
            {icon}
          </View>
        )}
      </View>
    </Animated.View>
  );
}

// ─── WorkflowCard ─────────────────────────────────────────────────────────────

interface WorkflowCardProps {
  name: string;
  status: string;
  lastRunAt?: string | null;
  creditsConsumed?: number;
  description?: string;
  onPress?: () => void;
  style?: ViewStyle;
}

export function WorkflowCard({
  name,
  status,
  lastRunAt,
  creditsConsumed,
  description,
  onPress,
  style,
}: WorkflowCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }: { pressed: boolean }) => [
        styles.workflowCard,
        pressed && styles.workflowCardPressed,
        style,
      ]}
    >
      <View style={styles.workflowCardTop}>
        <Text style={styles.workflowName} numberOfLines={1}>
          {name}
        </Text>
        <StatusBadge status={status} />
      </View>

      {description ? (
        <Text style={styles.workflowDescription} numberOfLines={2}>
          {description}
        </Text>
      ) : null}

      <View style={styles.workflowCardMeta}>
        {lastRunAt ? (
          <Text style={styles.metaText}>
            Last run: {new Date(lastRunAt).toLocaleDateString()}
          </Text>
        ) : (
          <Text style={styles.metaText}>Never run</Text>
        )}
        {creditsConsumed != null && (
          <Text style={styles.creditsText}>⚡ {creditsConsumed}</Text>
        )}
      </View>
    </Pressable>
  );
}

// ─── DataPreview ─────────────────────────────────────────────────────────────

interface DataPreviewProps {
  data: string;
  label?: string;
  maxLines?: number;
}

export function DataPreview({ data, label, maxLines = 8 }: DataPreviewProps) {
  return (
    <View style={styles.dataPreview}>
      {label && <Text style={styles.dataLabel}>{label}</Text>}
      <Text style={styles.dataText} numberOfLines={maxLines}>
        {data}
      </Text>
    </View>
  );
}

// ─── Skeleton ────────────────────────────────────────────────────────────────

export function SkeletonBox({ style }: { style?: ViewStyle }) {
  return <View style={[styles.skeleton, style]} />;
}

export function WorkflowCardSkeleton() {
  return (
    <View style={styles.workflowCard}>
      <View style={styles.workflowCardTop}>
        <SkeletonBox style={{ width: "55%", height: 16, borderRadius: 4 }} />
        <SkeletonBox style={{ width: 72, height: 22, borderRadius: 12 }} />
      </View>
      <SkeletonBox
        style={{ width: "80%", height: 12, borderRadius: 4, marginTop: 8 }}
      />
      <SkeletonBox
        style={{ width: "40%", height: 10, borderRadius: 4, marginTop: 6 }}
      />
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // StatusBadge
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontWeight: "600" },

  // MetricCard
  metricCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  metricTextBlock: { flex: 1 },
  metricTitle: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textMuted,
    fontWeight: "500",
  },
  metricValue: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.text,
    marginTop: 2,
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Spacing.sm,
  },

  // WorkflowCard
  workflowCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  workflowCardPressed: { opacity: 0.75 },
  workflowCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  workflowName: {
    flex: 1,
    fontSize: Typography.body.fontSize,
    fontWeight: "700",
    color: Colors.text,
  },
  workflowDescription: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textMuted,
    marginTop: 6,
    lineHeight: 18,
  },
  workflowCardMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaText: { fontSize: Typography.micro.fontSize, color: Colors.textMuted },
  creditsText: { fontSize: Typography.micro.fontSize, color: "#fbbf24", fontWeight: "600" },

  // DataPreview
  dataPreview: {
    backgroundColor: "#0d0d1a",
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dataLabel: {
    fontSize: Typography.micro.fontSize,
    color: Colors.textMuted,
    fontWeight: "600",
    marginBottom: 4,
  },
  dataText: {
    fontSize: 11,
    fontFamily: "monospace",
    color: "#a5b4fc",
    lineHeight: 16,
  },

  // Skeleton
  skeleton: { backgroundColor: Colors.border, borderRadius: 4 },
});
