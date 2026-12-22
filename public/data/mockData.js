/* ==========================================================================
   MINDORA — MOOD VISUAL CATALOG
   Provides canonical labels, emojis, fallback descriptions, and Chart.js
   colors for Mindora's five core mood categories. Motivational messages and
   wellness scores are served by the Laravel + MySQL backend.
   ========================================================================== */

/**
 * Visual metadata for the five core mood categories supported by Mindora.
 */
const MOOD_CATEGORIES = {
  happy: {
    key: "happy",
    label: "Happy",
    emoji: "😄",
    description: "Lighthearted, joyful, and grateful for the moment.",
    chartColor: "rgba(255, 241, 206, 0.96)",
    chartBorder: "#E0B95B"
  },
  good: {
    key: "good",
    label: "Good",
    emoji: "🙂",
    description: "Calm, steady, and quietly at ease with today.",
    chartColor: "rgba(227, 246, 238, 0.96)",
    chartBorder: "#78BFA3"
  },
  neutral: {
    key: "neutral",
    label: "Neutral",
    emoji: "😐",
    description: "Quiet, reflective, or simply taking things as they come.",
    chartColor: "rgba(220, 235, 255, 0.96)",
    chartBorder: "#7EA8E0"
  },
  tired: {
    key: "tired",
    label: "Tired",
    emoji: "😔",
    description: "Low on energy, sleepy, or needing quiet rest.",
    chartColor: "rgba(249, 227, 240, 0.96)",
    chartBorder: "#D992BC"
  },
  sad: {
    key: "sad",
    label: "Sad",
    emoji: "😢",
    description: "Heavy, tender, or needing extra kindness right now.",
    chartColor: "rgba(237, 229, 255, 0.96)",
    chartBorder: "#B99AEF"
  },
  angry: {
    key: "angry",
    label: "Angry",
    emoji: "😠",
    description: "Feeling angry, frustrated, irritated, or overwhelmed.",
    chartColor: "rgba(255, 224, 214, 0.96)",
    chartBorder: "#E08B78"
  }
};
