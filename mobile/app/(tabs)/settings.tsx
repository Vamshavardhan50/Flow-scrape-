import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Switch,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUser, useAuth } from "@clerk/clerk-expo";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useQuery } from "@tanstack/react-query";
import { fetchBilling } from "@/api/credentials";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";
import { formatNumber } from "@/utils/format";
import { useState } from "react";

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "";

export default function SettingsScreen() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const [notifs, setNotifs] = useState(true);

  const { data: billing } = useQuery({
    queryKey: ["billing"],
    queryFn: fetchBilling,
    staleTime: 120_000,
  });

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => signOut() },
    ]);
  };

  const openWeb = (path = "") =>
    Linking.openURL(WEB_URL ? `${WEB_URL}${path}` : "#");

  const initial = (
    user?.firstName?.[0] ??
    user?.emailAddresses[0]?.emailAddress[0] ??
    "U"
  ).toUpperCase();

  const fullName = user?.firstName
    ? `${user.firstName} ${user.lastName ?? ""}`.trim()
    : "User";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Settings</Text>

        {/* Profile Card */}
        <Animated.View entering={FadeInDown.delay(80)} style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{fullName}</Text>
            <Text style={styles.profileEmail}>
              {user?.emailAddresses[0]?.emailAddress ?? ""}
            </Text>
          </View>
        </Animated.View>

        {/* Credits Summary — read-only */}
        <Animated.View entering={FadeInDown.delay(160)} style={styles.creditsCard}>
          <View style={styles.creditsMeta}>
            <Text style={styles.creditsIcon}>⚡</Text>
            <View>
              <Text style={styles.creditsLabel}>Available Credits</Text>
              <Text style={styles.creditsValue}>
                {formatNumber(billing?.availableCredits ?? 0)}
              </Text>
            </View>
          </View>
          <Pressable
            style={styles.webBtn}
            onPress={() => openWeb("/billing")}
          >
            <Text style={styles.webBtnText}>Manage →</Text>
          </Pressable>
        </Animated.View>

        {/* Preferences */}
        <Animated.View entering={FadeInDown.delay(240)}>
          <SectionLabel label="Preferences" />
          <SettingToggle
            icon="🔔"
            label="Push Notifications"
            value={notifs}
            onChange={setNotifs}
          />
        </Animated.View>

        {/* Web-only Actions */}
        <Animated.View entering={FadeInDown.delay(320)}>
          <SectionLabel label="Web Dashboard" />

          <View style={styles.webCard}>
            <Text style={styles.webCardText}>
              Workflow editing, credentials, billing and advanced settings are
              available on the web dashboard.
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.openWebBtn,
                pressed && { opacity: 0.75 },
              ]}
              onPress={() => openWeb("/home")}
            >
              <Text style={styles.openWebBtnText}>Open Web Dashboard</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* About */}
        <Animated.View entering={FadeInDown.delay(400)}>
          <SectionLabel label="About" />
          <InfoRow label="App" value="FlowScrape Monitor" />
          <InfoRow label="Version" value="1.0.0" />
          <InfoRow label="SDK" value="Expo 52 · React Native 0.76" />
        </Animated.View>

        {/* Sign Out */}
        <Animated.View entering={FadeInDown.delay(480)}>
          <Pressable
            style={({ pressed }) => [
              styles.signOutBtn,
              pressed && { opacity: 0.7 },
            ]}
            onPress={handleSignOut}
          >
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

function SettingToggle({
  icon,
  label,
  value,
  onChange,
}: {
  icon: string;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingIcon}>{icon}</Text>
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: Colors.bgElevated, true: Colors.primary }}
        thumbColor={Colors.white}
      />
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, paddingBottom: 48 },

  title: { ...Typography.h2, color: Colors.text, marginBottom: Spacing.lg },

  profileCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { ...Typography.h2, color: Colors.white },
  profileInfo: { flex: 1 },
  profileName: { ...Typography.h4, color: Colors.text },
  profileEmail: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },

  creditsCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  creditsMeta: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  creditsIcon: { fontSize: 28 },
  creditsLabel: { ...Typography.caption, color: Colors.textSecondary },
  creditsValue: { ...Typography.h3, color: Colors.warning },
  webBtn: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  webBtnText: { ...Typography.captionBold, color: Colors.text },

  sectionLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: Spacing.lg,
    marginBottom: Spacing.xs,
    paddingHorizontal: 4,
  },

  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: 2,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingIcon: { fontSize: 18, width: 24 },
  settingLabel: { ...Typography.bodyMedium, color: Colors.text, flex: 1 },
  infoValue: { ...Typography.caption, color: Colors.textMuted },

  webCard: {
    backgroundColor: `${Colors.primary}12`,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: `${Colors.primary}30`,
    gap: Spacing.md,
  },
  webCardText: { ...Typography.body, color: Colors.textSecondary, lineHeight: 20 },
  openWebBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.sm,
    alignItems: "center",
  },
  openWebBtnText: { ...Typography.bodyMedium, color: Colors.white },

  signOutBtn: {
    marginTop: Spacing["2xl"],
    backgroundColor: `${Colors.error}18`,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.error,
  },
  signOutText: { ...Typography.h4, color: Colors.error },
});
