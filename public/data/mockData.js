/* ==========================================================================
   MINDORA — MOCK DATA & MOOD DEFINITIONS
   Provides mood categories, empathetic motivational messages, and initial
   prototype data stored in LocalStorage on first load.
   ========================================================================== */

/**
 * The four core mood categories supported by Mindora.
 * Each mood includes a pastel card background, chart colors, and a numeric
 * wellness score (1-4) used exclusively for the trend line chart.
 */
const MOOD_CATEGORIES = {
  happy: {
    key: "happy",
    label: "Happy",
    emoji: "😄",
    description: "Lighthearted, joyful, and grateful for the moment.",
    pastelBg: "#F8E4D6",
    chartColor: "rgba(248, 228, 214, 0.95)",
    chartBorder: "#DF9E74",
    score: 5,
    motivationalMessages: [
      "Let yourself enjoy this moment. You deserve to appreciate the good things.",
      "Warmth like this is worth savoring. Notice what brought a smile to your day."
    ]
  },
  good: {
    key: "good",
    label: "Good",
    emoji: "🙂",
    description: "Calm, steady, and quietly at ease with today.",
    pastelBg: "#DDF1EA",
    chartColor: "rgba(221, 241, 234, 0.95)",
    chartBorder: "#7BBFA6",
    score: 4,
    motivationalMessages: [
      "Small moments of peace are worth celebrating, too.",
      "Steady, gentle days build a strong foundation for your wellbeing."
    ]
  },
  neutral: {
    key: "neutral",
    label: "Neutral",
    emoji: "😐",
    description: "Quiet, reflective, or simply taking things as they come.",
    pastelBg: "#DCEAF7",
    chartColor: "rgba(220, 234, 247, 0.95)",
    chartBorder: "#7FA9D4",
    score: 3,
    motivationalMessages: [
      "You don't have to feel anything extraordinary today. Just being here is enough.",
      "An ordinary, unhurried day can still be a meaningful pause for your mind."
    ]
  },
  tired: {
    key: "tired",
    label: "Tired",
    emoji: "😔",
    description: "Low on energy, sleepy, or needing quiet rest.",
    pastelBg: "#F5DFE3",
    chartColor: "rgba(245, 223, 227, 0.95)",
    chartBorder: "#D18A9A",
    score: 2,
    motivationalMessages: [
      "Rest is part of healing, not a reward you have to earn. Be gentle with your pace today.",
      "It is okay to slow down when your energy feels low. Give yourself permission to pause."
    ]
  },
  sad: {
    key: "sad",
    label: "Sad",
    emoji: "😢",
    description: "Heavy, tender, or needing extra kindness right now.",
    pastelBg: "#E8DFF5",
    chartColor: "rgba(232, 223, 245, 0.95)",
    chartBorder: "#9D84C7",
    score: 1,
    motivationalMessages: [
      "It's okay to have difficult days. Give yourself the space and kindness you need.",
      "Heavy feelings do not need to be rushed away. Take one gentle breath at a time."
    ]
  }
};
