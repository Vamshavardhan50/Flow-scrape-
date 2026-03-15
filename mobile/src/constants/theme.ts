// ─── Color Palette ─────────────────────────────────────────────────────────
export const Colors = {
  // Backgrounds
  bg: "#0f0f13",
  bgCard: "#18181f",
  bgElevated: "#22223a",
  bgInput: "#1c1c27",

  // Brand
  primary: "#6c47ff",
  primaryLight: "#8b6dff",
  primaryDark: "#4f30d6",
  secondary: "#ff6b6b",

  // Status
  success: "#22c55e",
  warning: "#f59e0b",
  error: "#ef4444",
  info: "#3b82f6",

  // Status — execution
  running: "#3b82f6",
  completed: "#22c55e",
  failed: "#ef4444",
  pending: "#f59e0b",
  created: "#8b5cf6",

  // Text
  text: "#ffffff",
  textSecondary: "#a0a0b5",
  textMuted: "#5c5c7a",
  textInverse: "#0f0f13",

  // Borders
  border: "#2a2a3d",
  borderLight: "#3a3a57",

  // Misc
  white: "#ffffff",
  black: "#000000",
  transparent: "transparent",
  overlay: "rgba(0,0,0,0.6)",
} as const;

// ─── Typography ────────────────────────────────────────────────────────────
export const Typography = {
  h1: { fontSize: 28, fontWeight: "700" as const, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: "700" as const, letterSpacing: -0.3 },
  h3: { fontSize: 18, fontWeight: "600" as const },
  h4: { fontSize: 16, fontWeight: "600" as const },
  body: { fontSize: 14, fontWeight: "400" as const },
  bodyMedium: { fontSize: 14, fontWeight: "500" as const },
  caption: { fontSize: 12, fontWeight: "400" as const },
  captionBold: { fontSize: 12, fontWeight: "600" as const },
  micro: { fontSize: 10, fontWeight: "500" as const },
} as const;

// ─── Spacing ───────────────────────────────────────────────────────────────
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
} as const;

// ─── Radius ────────────────────────────────────────────────────────────────
export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
} as const;

// ─── Shadows ───────────────────────────────────────────────────────────────
export const Shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 5,
  },
  glow: {
    shadowColor: "#6c47ff",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
} as const;

// ─── Animation durations ───────────────────────────────────────────────────
export const Duration = {
  fast: 150,
  normal: 250,
  slow: 400,
} as const;
