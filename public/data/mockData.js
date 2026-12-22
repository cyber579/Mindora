/* ==========================================================================
   MINDORA — MOOD VISUAL CATALOG
   Provides canonical labels, emojis, descriptions, and Chart.js colors for
   Mindora's six mood categories. Motivational messages and mood statistics
   are served by the Laravel + MySQL backend.
   ========================================================================== */

/**
 * Visual metadata for the six mood categories supported by Mindora.
 */
const MOOD_CATEGORIES = {
  happy: {
    moodId: 1,
    key: "happy",
    label: "Happy",
    emoji: "😄",
    chartPosition: 5,
    description: "Lighthearted, joyful, and grateful for the moment.",
    chartColor: "rgba(255, 241, 206, 0.96)",
    chartBorder: "#E0B95B"
  },
  good: {
    moodId: 2,
    key: "good",
    label: "Good",
    emoji: "🙂",
    chartPosition: 4,
    description: "Calm, steady, and quietly at ease with today.",
    chartColor: "rgba(227, 246, 238, 0.96)",
    chartBorder: "#78BFA3"
  },
  neutral: {
    moodId: 3,
    key: "neutral",
    label: "Neutral",
    emoji: "😐",
    chartPosition: 3,
    description: "Quiet, reflective, or simply taking things as they come.",
    chartColor: "rgba(220, 235, 255, 0.96)",
    chartBorder: "#7EA8E0"
  },
  tired: {
    moodId: 4,
    key: "tired",
    label: "Tired",
    emoji: "😔",
    chartPosition: 2,
    description: "Low on energy, sleepy, or needing quiet rest.",
    chartColor: "rgba(249, 227, 240, 0.96)",
    chartBorder: "#D992BC"
  },
  sad: {
    moodId: 5,
    key: "sad",
    label: "Sad",
    emoji: "😢",
    chartPosition: 1,
    description: "Heavy, tender, or needing extra kindness right now.",
    chartColor: "rgba(237, 229, 255, 0.96)",
    chartBorder: "#B99AEF"
  },
  angry: {
    moodId: 6,
    key: "angry",
    label: "Angry",
    emoji: "😠",
    chartPosition: 0,
    description: "Feeling angry, frustrated, irritated, or overwhelmed.",
    chartColor: "rgba(255, 224, 214, 0.96)",
    chartBorder: "#E08B78"
  }
};

/**
 * Returns Mindora's six canonical mood categories ordered explicitly by moodId (1..6).
 */
function getOrderedMoodCategories() {
  return Object.values(MOOD_CATEGORIES)
    .slice()
    .sort((a, b) => a.moodId - b.moodId);
}

/**
 * Resolves a mood category object by explicit mood_id first, then mood key string.
 */
function resolveMoodCategory(entryOrKey) {
  if (entryOrKey && typeof entryOrKey === "object") {
    const targetId = Number(entryOrKey.mood_id ?? entryOrKey.moodId);
    if (Number.isFinite(targetId) && targetId > 0) {
      const byId = Object.values(MOOD_CATEGORIES).find((item) => item.moodId === targetId);
      if (byId) return byId;
    }
    const objKey = typeof (entryOrKey.mood ?? entryOrKey.key) === "string"
      ? String(entryOrKey.mood ?? entryOrKey.key).toLowerCase()
      : "";
    if (objKey && MOOD_CATEGORIES[objKey]) {
      return MOOD_CATEGORIES[objKey];
    }
    return MOOD_CATEGORIES.neutral;
  }

  const key = typeof entryOrKey === "string" ? entryOrKey.toLowerCase() : "";
  return MOOD_CATEGORIES[key] || MOOD_CATEGORIES.neutral;
}
