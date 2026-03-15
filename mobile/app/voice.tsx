import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";
import { useQueryClient } from "@tanstack/react-query";
import apiClient from "@/api/client";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";

type ScreenState =
  | "idle"
  | "recording"
  | "transcribing"
  | "ready"
  | "generating";

export default function VoiceWorkflowScreen() {
  const router = useRouter();
  const qc = useQueryClient();

  const [state, setState] = useState<ScreenState>("idle");
  const [transcript, setTranscript] = useState("");
  const [workflowName, setWorkflowName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);

  // Pulse animation for the mic button while recording
  const scale = useSharedValue(1);
  const animatedMic = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  function startPulse() {
    scale.value = withRepeat(
      withSequence(withTiming(1.15, { duration: 500 }), withTiming(1, { duration: 500 })),
      -1,
    );
  }
  function stopPulse() {
    scale.value = withTiming(1, { duration: 200 });
  }

  async function startRecording() {
    setErrorMsg(null);
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Microphone permission",
          "Please allow microphone access to use voice workflow creation.",
        );
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      recordingRef.current = recording;
      setState("recording");
      startPulse();
    } catch (e: unknown) {
      setErrorMsg("Could not start recording");
    }
  }

  async function stopRecording() {
    stopPulse();
    setState("transcribing");

    try {
      const recording = recordingRef.current;
      if (!recording) return;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      recordingRef.current = null;

      if (!uri) {
        setErrorMsg("Recording failed — no audio captured.");
        setState("idle");
        return;
      }

      // Upload to Whisper transcription endpoint
      const form = new FormData();
      form.append("audio", {
        uri,
        name: "voice.m4a",
        type: "audio/m4a",
      } as unknown as Blob);

      const res = await apiClient.post<{ transcript: string }>(
        "/api/mobile/voice-transcript",
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );

      setTranscript(res.data.transcript);
      setState("ready");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Transcription failed";
      setErrorMsg(msg);
      setState("idle");
    }
  }

  async function handleGenerate() {
    if (!transcript.trim()) return;
    setState("generating");
    setErrorMsg(null);

    try {
      const res = await apiClient.post<{ workflowId: string }>(
        "/api/mobile/voice-workflow",
        { transcript: transcript.trim(), name: workflowName.trim() || undefined },
      );

      qc.invalidateQueries({ queryKey: ["workflows"] });
      Alert.alert(
        "Workflow created!",
        `"${workflowName || "Voice Workflow"}" was created as a draft.\n\nOpen the web dashboard to edit and publish it.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Generation failed";
      setErrorMsg(msg);
      setState("ready");
    }
  }

  function reset() {
    setTranscript("");
    setWorkflowName("");
    setErrorMsg(null);
    setState("idle");
  }

  const isRecording = state === "recording";
  const isBusy = state === "transcribing" || state === "generating";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
              <Ionicons name="chevron-back" size={22} color={Colors.text} />
            </Pressable>
            <Text style={styles.title}>Voice Workflow</Text>
            <View style={{ width: 32 }} />
          </View>

          <Text style={styles.subtitle}>
            Describe your workflow by voice and AI will build it for you.
          </Text>

          {/* Mic button */}
          <View style={styles.micSection}>
            <Animated.View style={animatedMic}>
              <Pressable
                style={[
                  styles.micBtn,
                  isRecording && styles.micBtnActive,
                  isBusy && styles.micBtnDisabled,
                ]}
                onPress={isRecording ? stopRecording : startRecording}
                disabled={isBusy || state === "ready"}
              >
                {isBusy ? (
                  <ActivityIndicator size="large" color="#fff" />
                ) : (
                  <Ionicons
                    name={isRecording ? "stop-circle" : "mic"}
                    size={40}
                    color={isRecording ? "#fca5a5" : "#fff"}
                  />
                )}
              </Pressable>
            </Animated.View>

            <Text style={styles.micHint}>
              {state === "idle" && "Tap to start speaking"}
              {state === "recording" && "Listening… tap to stop"}
              {state === "transcribing" && "Transcribing your voice…"}
              {state === "ready" && "Review your transcript below"}
              {state === "generating" && "AI is building your workflow…"}
            </Text>
          </View>

          {/* Error */}
          {errorMsg && (
            <View style={styles.errorBox}>
              <Ionicons name="warning-outline" size={16} color="#f87171" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          {/* Transcript editor (shown when ready) */}
          {(state === "ready" || state === "generating") && (
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Transcript</Text>
              <TextInput
                style={styles.transcriptInput}
                value={transcript}
                onChangeText={setTranscript}
                multiline
                textAlignVertical="top"
                editable={state === "ready"}
                placeholderTextColor={Colors.textMuted}
              />

              <Text style={[styles.cardLabel, { marginTop: Spacing.md }]}>
                Workflow name (optional)
              </Text>
              <TextInput
                style={styles.nameInput}
                value={workflowName}
                onChangeText={setWorkflowName}
                placeholder="e.g. Amazon Price Scraper"
                placeholderTextColor={Colors.textMuted}
                editable={state === "ready"}
              />

              {/* Actions */}
              <View style={styles.actions}>
                <Pressable
                  style={styles.clearBtn}
                  onPress={reset}
                  disabled={state === "generating"}
                >
                  <Text style={styles.clearBtnText}>Clear</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.generateBtn,
                    (!transcript.trim() || state === "generating") &&
                      styles.generateBtnDisabled,
                  ]}
                  onPress={handleGenerate}
                  disabled={!transcript.trim() || state === "generating"}
                >
                  {state === "generating" ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Ionicons name="sparkles" size={16} color="#fff" />
                  )}
                  <Text style={styles.generateBtnText}>
                    {state === "generating" ? "Generating…" : "Generate Workflow"}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Manual text fallback (always visible when idle) */}
          {state === "idle" && (
            <View style={styles.card}>
              <Text style={styles.orDividerText}>— or type your description —</Text>
              <TextInput
                style={styles.transcriptInput}
                value={transcript}
                onChangeText={(t: string) => {
                  setTranscript(t);
                  if (t.trim()) setState("ready");
                }}
                multiline
                textAlignVertical="top"
                placeholder="Describe what you want your workflow to do…"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.md, paddingBottom: 60 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: { fontSize: 18, fontWeight: "700", color: Colors.text },
  subtitle: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: Spacing.xl,
  },

  micSection: { alignItems: "center", marginBottom: Spacing.xl, gap: 16 },
  micBtn: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  micBtnActive: { backgroundColor: "#dc2626" },
  micBtnDisabled: { opacity: 0.6 },
  micHint: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textMuted,
    textAlign: "center",
  },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#3b0a0a",
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: "#ef4444",
  },
  errorText: { flex: 1, fontSize: Typography.caption.fontSize, color: "#f87171" },

  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  cardLabel: {
    fontSize: Typography.micro.fontSize,
    color: Colors.textMuted,
    fontWeight: "600",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  transcriptInput: {
    minHeight: 100,
    color: Colors.text,
    fontSize: Typography.body.fontSize,
    lineHeight: 22,
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nameInput: {
    height: 42,
    color: Colors.text,
    fontSize: Typography.body.fontSize,
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  clearBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bgCard,
  },
  clearBtnText: { color: Colors.text, fontWeight: "600", fontSize: Typography.caption.fontSize },
  generateBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  generateBtnDisabled: { opacity: 0.5 },
  generateBtnText: { color: "#fff", fontWeight: "700", fontSize: Typography.caption.fontSize },

  orDividerText: {
    textAlign: "center",
    color: Colors.textMuted,
    fontSize: Typography.micro.fontSize,
    marginBottom: Spacing.sm,
  },
});
