import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useSSO } from "@clerk/clerk-expo";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect } from "react";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";

WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  const { startSSOFlow } = useSSO();
  const [loading, setLoading] = require("react").useState(false);

  const handleGoogleSignIn = useCallback(async () => {
    try {
      setLoading(true);
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
      });
      if (createdSessionId) {
        await setActive!({ session: createdSessionId });
      }
    } catch (err) {
      console.error("Sign in error:", err);
    } finally {
      setLoading(false);
    }
  }, [startSSOFlow]);

  return (
    <LinearGradient
      colors={["#0f0f13", "#1a0f2e", "#0f0f13"]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Glow orb */}
      <View style={styles.glowOrb} />

      <Animated.View entering={FadeIn.delay(100)} style={styles.logoContainer}>
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>FS</Text>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200)} style={styles.hero}>
        <Text style={styles.title}>FlowScrape</Text>
        <Text style={styles.subtitle}>
          Intelligent data extraction{"\n"}at your fingertips
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(400)} style={styles.features}>
        {[
          { icon: "⚡", label: "Run workflows from anywhere" },
          { icon: "📊", label: "Live execution monitoring" },
          { icon: "🔔", label: "Instant alerts & notifications" },
        ].map((f) => (
          <View key={f.label} style={styles.featureRow}>
            <Text style={styles.featureIcon}>{f.icon}</Text>
            <Text style={styles.featureLabel}>{f.label}</Text>
          </View>
        ))}
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(600)} style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
          onPress={handleGoogleSignIn}
          disabled={loading}
        >
          <LinearGradient
            colors={["#6c47ff", "#8b6dff"]}
            style={styles.btnGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.googleIcon}>G</Text>
                <Text style={styles.btnText}>Continue with Google</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        <Text style={styles.disclaimer}>
          By continuing, you agree to our Terms of Service
        </Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: 80,
    paddingBottom: 40,
    justifyContent: "space-between",
  },
  glowOrb: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#6c47ff",
    opacity: 0.08,
    top: -80,
    alignSelf: "center",
  },
  logoContainer: { alignItems: "center" },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 20,
    elevation: 10,
  },
  logoText: { fontSize: 28, fontWeight: "800", color: "#fff" },
  hero: { alignItems: "center" },
  title: {
    ...Typography.h1,
    color: Colors.text,
    fontSize: 36,
    textAlign: "center",
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: Spacing.sm,
    lineHeight: 22,
  },
  features: {
    gap: Spacing.md,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  featureIcon: { fontSize: 20 },
  featureLabel: { ...Typography.bodyMedium, color: Colors.text },
  actions: { gap: Spacing.md },
  btn: { borderRadius: Radius.lg, overflow: "hidden" },
  btnPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  btnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 54,
    gap: Spacing.sm,
  },
  googleIcon: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fff",
    backgroundColor: "rgba(255,255,255,0.2)",
    width: 28,
    height: 28,
    textAlign: "center",
    lineHeight: 28,
    borderRadius: 14,
  },
  btnText: { ...Typography.h4, color: Colors.white },
  disclaimer: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: "center",
  },
});
