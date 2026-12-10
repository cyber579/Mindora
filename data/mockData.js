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

/**
 * Helper to compute a YYYY-MM-DD date string relative to today.
 * Used so the prototype mock history always looks current regardless of
 * when the student runs the application.
 */
function buildRelativeDateKey(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Builds the initial seed dataset for the Mindora frontend prototype.
 * Note: Today (daysAgo = 0) is intentionally left unchecked for the demo
 * user so you can test the Daily Mood Check-in flow right after signing in.
 */
function createInitialMockData() {
  const demoUserId = "user_amara";

  const demoUser = {
    id: demoUserId,
    name: "Amara Lane",
    email: "amara.lane@mindora.app",
    bio: "Quiet girl who loves the rain.",
    avatar: { type: "initials", value: "" },
    // Stored only for local prototype login verification; never displayed in UI.
    password: "mindora123",
    createdAt: buildRelativeDateKey(88),
    // Seeded as an already-registered returning user so Dashboard says "welcome back".
    loginCount: 1
  };

  // Realistic pattern of past mood check-ins across the last ~75 days (excluding today).
  const checkInPattern = [
    { daysAgo: 1, mood: "good" },
    { daysAgo: 2, mood: "happy" },
    { daysAgo: 3, mood: "tired" },
    { daysAgo: 4, mood: "good" },
    { daysAgo: 5, mood: "sad" },
    { daysAgo: 6, mood: "neutral" },
    { daysAgo: 7, mood: "tired" },
    { daysAgo: 8, mood: "happy" },
    { daysAgo: 10, mood: "happy" },
    { daysAgo: 12, mood: "neutral" },
    { daysAgo: 14, mood: "good" },
    { daysAgo: 15, mood: "tired" },
    { daysAgo: 16, mood: "sad" },
    { daysAgo: 18, mood: "neutral" },
    { daysAgo: 20, mood: "good" },
    { daysAgo: 22, mood: "happy" },
    { daysAgo: 25, mood: "good" },
    { daysAgo: 28, mood: "neutral" },
    { daysAgo: 34, mood: "happy" },
    { daysAgo: 39, mood: "good" },
    { daysAgo: 42, mood: "tired" },
    { daysAgo: 45, mood: "sad" },
    { daysAgo: 52, mood: "good" },
    { daysAgo: 60, mood: "happy" },
    { daysAgo: 68, mood: "neutral" },
    { daysAgo: 74, mood: "good" }
  ];

  const moodCheckins = checkInPattern.map((item, index) => {
    const moodInfo = MOOD_CATEGORIES[item.mood];
    const messageList = moodInfo.motivationalMessages;
    return {
      id: `checkin_seed_${index + 1}`,
      userId: demoUserId,
      date: buildRelativeDateKey(item.daysAgo),
      mood: item.mood,
      motivationalMessage: messageList[index % messageList.length],
      createdAt: `${buildRelativeDateKey(item.daysAgo)}T09:15:00.000Z`
    };
  });

  // Independent sample journal entries (never tied to mood check-ins).
  const journalEntries = [
    {
      id: "journal_seed_1",
      userId: demoUserId,
      title: "A Little Moment of Happiness",
      content:
        "I made time for a slow cup of tea near the window this morning before opening my laptop. Watching the light shift across the desk reminded me that peaceful mornings do not require a special occasion.",
      date: buildRelativeDateKey(1),
      updatedAt: `${buildRelativeDateKey(1)}T08:40:00.000Z`
    },
    {
      id: "journal_seed_2",
      userId: demoUserId,
      title: "Things I Want to Remember",
      content:
        "1. Progress rarely looks dramatic while it is happening.\n2. Saying no to extra noise protects the energy needed for things that truly matter.\n3. Drinking water and stepping outside for ten minutes helps more than scrolling.",
      date: buildRelativeDateKey(3),
      updatedAt: `${buildRelativeDateKey(3)}T19:20:00.000Z`
    },
    {
      id: "journal_seed_3",
      userId: demoUserId,
      title: "A Quiet Day for Myself",
      content:
        "Today moved at an unhurried pace. I finished reading two chapters of a book I had set aside for weeks and listened to soft acoustic music in the afternoon. Nothing urgent, just breathing room.",
      date: buildRelativeDateKey(6),
      updatedAt: `${buildRelativeDateKey(6)}T17:05:00.000Z`
    },
    {
      id: "journal_seed_4",
      userId: demoUserId,
      title: "My Thoughts Today",
      content:
        "Some weeks feel fuller than others, and that is okay. Putting thoughts onto paper always makes my head feel a little lighter and clearer before evening.",
      date: buildRelativeDateKey(11),
      updatedAt: `${buildRelativeDateKey(11)}T21:10:00.000Z`
    }
  ];

  return {
    users: [demoUser],
    moodCheckins,
    journalEntries
  };
}
