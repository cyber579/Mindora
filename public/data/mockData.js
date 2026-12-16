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
    pastelBg: "#FFF1CE",
    chartColor: "rgba(255, 241, 206, 0.96)",
    chartBorder: "#E0B95B",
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
    pastelBg: "#E3F6EE",
    chartColor: "rgba(227, 246, 238, 0.96)",
    chartBorder: "#78BFA3",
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
    pastelBg: "#DCEBFF",
    chartColor: "rgba(220, 235, 255, 0.96)",
    chartBorder: "#7EA8E0",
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
    pastelBg: "#F9E3F0",
    chartColor: "rgba(249, 227, 240, 0.96)",
    chartBorder: "#D992BC",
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
    pastelBg: "#EDE5FF",
    chartColor: "rgba(237, 229, 255, 0.96)",
    chartBorder: "#B99AEF",
    score: 1,
    motivationalMessages: [
      "It's okay to have difficult days. Give yourself the space and kindness you need.",
      "Heavy feelings do not need to be rushed away. Take one gentle breath at a time."
    ]
  }
};
