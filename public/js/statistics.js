/* ==========================================================================
   MINDORA — MOOD STATISTICS PAGE (Page 8)
   Fetches server-computed mood metrics from GET /api/statistics (calculated
   exclusively from mood_checkins) and draws Doughnut, Bar, and Line charts.
   ========================================================================== */

const MOOD_ID_KEY_MAP = {
  1: "happy",
  2: "good",
  3: "neutral",
  4: "tired",
  5: "sad",
  6: "angry"
};

const MOOD_CHART_POSITIONS = {
  happy: 5,
  good: 4,
  neutral: 3,
  tired: 2,
  sad: 1,
  angry: 0
};

const MOOD_TREND_ORDER = ["angry", "sad", "tired", "neutral", "good", "happy"];

/**
 * Resolves the canonical mood key for a trend point using mood_id first, then mood name.
 */
function resolveTrendMoodKey(entry) {
  if (!entry) return "neutral";
  if (entry.mood_id && MOOD_ID_KEY_MAP[entry.mood_id]) {
    return MOOD_ID_KEY_MAP[entry.mood_id];
  }
  const key = typeof entry.mood === "string" ? entry.mood.toLowerCase() : "";
  return MOOD_CATEGORIES[key] ? key : "neutral";
}

/**
 * Builds the categorical line-chart dataset configuration for Mood Trends Over Time.
 */
function buildMoodTrendChartConfig(trendEntries = [], sharedFont = { family: "Nunito, system-ui, sans-serif", color: "#29204F" }, sharedTooltip = {}) {
  const safeEntries = Array.isArray(trendEntries) ? trendEntries : [];
  const trendLabels = safeEntries.map((entry) => formatShortDate(entry.date));
  const trendValues = safeEntries.map((entry) => {
    const moodKey = resolveTrendMoodKey(entry);
    return MOOD_CHART_POSITIONS[moodKey];
  });

  return {
    type: "line",
    data: {
      labels: trendLabels,
      datasets: [
        {
          label: "Daily Mood",
          data: trendValues,
          borderColor: "#9D7AE3",
          borderWidth: 2.5,
          backgroundColor: "rgba(237, 229, 255, 0.42)",
          pointBackgroundColor: safeEntries.map((entry) => {
            const moodKey = resolveTrendMoodKey(entry);
            return (MOOD_CATEGORIES[moodKey] || MOOD_CATEGORIES.neutral).chartBorder;
          }),
          pointBorderColor: "#FFFFFF",
          pointBorderWidth: 2.5,
          pointRadius: 5,
          pointHoverRadius: 7,
          tension: 0.34,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...sharedTooltip,
          callbacks: {
            title: (items) => {
              if (!items || !items.length) return "";
              const entry = safeEntries[items[0].dataIndex];
              return entry && entry.date ? formatShortDate(entry.date) : "";
            },
            label: (context) => {
              const entry = safeEntries[context.dataIndex];
              const moodInfo = MOOD_CATEGORIES[resolveTrendMoodKey(entry)] || MOOD_CATEGORIES.neutral;
              return ` ${moodInfo.label} ${moodInfo.emoji}`;
            }
          }
        }
      },
      scales: {
        y: {
          type: "linear",
          min: 0,
          max: 5,
          border: { display: false },
          ticks: {
            stepSize: 1,
            autoSkip: false,
            color: "#6D6295",
            padding: 10,
            font: { family: sharedFont.family, size: 12, weight: "600" },
            callback: (value) => {
              const moodKey = MOOD_TREND_ORDER[value];
              const moodInfo = moodKey ? MOOD_CATEGORIES[moodKey] : null;
              return moodInfo ? `${moodInfo.label} ${moodInfo.emoji}` : "";
            }
          },
          grid: { color: "rgba(185, 154, 239, 0.2)", tickLength: 0 }
        },
        x: {
          border: { display: false },
          ticks: {
            maxTicksLimit: 8,
            maxRotation: 0,
            color: "#6D6295",
            padding: 8,
            font: { family: sharedFont.family, size: 12, weight: "600" }
          },
          grid: { display: false }
        }
      }
    }
  };
}

let selectedStatsPeriodDays = 30;
const activeChartInstances = {
  doughnut: null,
  bar: null,
  line: null
};

/**
 * Destroys any existing Chart.js instances before drawing fresh ones
 * so canvas elements do not overlap or leak memory.
 */
function destroyExistingCharts() {
  Object.keys(activeChartInstances).forEach((key) => {
    if (activeChartInstances[key]) {
      activeChartInstances[key].destroy();
      activeChartInstances[key] = null;
    }
  });
}

/**
 * Fetches statistics for the active period and renders #page-statistics.
 */
async function renderStatisticsPage() {
  const container = document.getElementById("page-statistics");
  if (!container || !getCurrentUser()) return;

  destroyExistingCharts();

  container.innerHTML = `
    <div class="card">
      <p class="page-subtitle">Calculating your mood insights...</p>
    </div>
  `;

  try {
    const stats = await apiRequest(`/api/statistics?period=${selectedStatsPeriodDays}`);
    if (!getCurrentUser()) return;

    const periods = [7, 30, 90];
    const totalCheckins = stats.total_checkins || 0;
    const counts = stats.counts || {
      happy: 0,
      good: 0,
      neutral: 0,
      tired: 0,
      sad: 0,
      angry: 0
    };
    const topMoodInfo = stats.top_mood ? MOOD_CATEGORIES[stats.top_mood.key] : null;
    const topMoodCount = stats.top_mood ? stats.top_mood.count : 0;
    const topMoodPercent = stats.top_mood ? stats.top_mood.percentage : 0;
    const positiveShare = stats.positive_share || 0;
    const positiveCount = stats.positive_count || 0;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <p class="page-eyebrow">EMOTIONAL INSIGHTS</p>
          <h1 id="statisticsPageTitle" class="page-title">Mood Statistics</h1>
          <p class="page-subtitle">
            A gentle visual summary calculated exclusively from your daily Mood Check-ins.
          </p>
        </div>
      </div>

      <div class="stats-filter-row">
        <div class="period-pills" role="group" aria-label="Statistics time period">
          ${periods
            .map(
              (days) => `
                <button
                  type="button"
                  class="period-pill-btn ${selectedStatsPeriodDays === days ? "is-active" : ""}"
                  data-stats-period="${days}"
                >
                  Last ${days} Days
                </button>
              `
            )
            .join("")}
        </div>
      </div>

      ${
        totalCheckins === 0
          ? `
            <div class="empty-state">
              <div class="empty-state-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--lg")}</div>
              <h2 class="empty-state-title">No check-ins in the last ${selectedStatsPeriodDays} days</h2>
              <p class="empty-state-text">
                Complete daily Mood Check-ins to see your mood distribution, frequency, and emotional trends over time.
              </p>
              <button type="button" class="btn btn-primary" data-navigate="mood">
                Go to Mood Check-in
              </button>
            </div>
          `
          : `
            <div class="stats-summary-grid">
              <article class="card stat-kpi-card stat-kpi-card--mint">
                <span class="stat-kpi-label">Total Mood Check-ins</span>
                <div class="stat-kpi-value">${totalCheckins}</div>
                <span class="stat-kpi-subtext">Recorded in the last ${selectedStatsPeriodDays} days</span>
              </article>

              <article class="card stat-kpi-card stat-kpi-card--blue">
                <span class="stat-kpi-label">Most Frequent Mood</span>
                <div class="stat-kpi-value">
                  <span>${topMoodInfo ? getMoodBunnySvg(topMoodInfo.key, "bunny-mascot--sm") : "—"}</span>
                  <span>${topMoodInfo ? escapeHtml(topMoodInfo.label) : "None"}</span>
                </div>
                <span class="stat-kpi-subtext">
                  ${topMoodInfo ? `${topMoodCount} check-ins (${topMoodPercent}%)` : ""}
                </span>
              </article>

              <article class="card stat-kpi-card stat-kpi-card--lavender">
                <span class="stat-kpi-label">Happy & Good Days</span>
                <div class="stat-kpi-value">${positiveShare}%</div>
                <span class="stat-kpi-subtext">${positiveCount} uplifting or steady days</span>
              </article>
            </div>

            <div class="charts-grid">
              <article class="card chart-card">
                <div class="chart-card-header">
                  <h2 class="chart-card-title">Mood Distribution</h2>
                  <p class="chart-card-subtitle">Share of each mood across your check-ins</p>
                </div>
                <div class="chart-canvas-wrap">
                  <canvas id="moodDoughnutChart" aria-label="Mood distribution doughnut chart"></canvas>
                </div>
              </article>

              <article class="card chart-card">
                <div class="chart-card-header">
                  <h2 class="chart-card-title">Mood Frequency</h2>
                  <p class="chart-card-subtitle">How many times each mood was recorded</p>
                </div>
                <div class="chart-canvas-wrap">
                  <canvas id="moodBarChart" aria-label="Mood frequency bar chart"></canvas>
                </div>
              </article>

              <article class="card chart-card chart-card--wide">
                <div class="chart-card-header">
                  <h2 class="chart-card-title">Mood Trends Over Time</h2>
                  <p class="chart-card-subtitle">Your emotional patterns across six moods</p>
                </div>
                <div class="chart-canvas-wrap chart-canvas-wrap--tall">
                  <canvas id="moodTrendChart" aria-label="Categorical mood trends line chart across six moods"></canvas>
                </div>
              </article>
            </div>
          `
      }
    `;

    container.querySelectorAll("[data-stats-period]").forEach((button) => {
      button.addEventListener("click", () => {
        selectedStatsPeriodDays = Number(button.getAttribute("data-stats-period"));
        renderStatisticsPage();
      });
    });

    if (totalCheckins > 0) {
      renderStatisticsCharts({ counts, trend: stats.trend || [] });
    }
  } catch (error) {
    if (error.status === 401) return;
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-emoji" aria-hidden="true">📊</div>
        <h2 class="empty-state-title">Could not load statistics</h2>
        <p class="empty-state-text">${escapeHtml(error.message)}</p>
        <button type="button" class="btn btn-primary" id="retryStatsBtn">Try Again</button>
      </div>
    `;
    document.getElementById("retryStatsBtn")?.addEventListener("click", renderStatisticsPage);
  }
}

/**
 * Draws the Doughnut, Bar, and Line charts using Chart.js.
 */
function renderStatisticsCharts(stats) {
  if (typeof window.Chart === "undefined") {
    showToast("Chart.js could not load (check internet connection).", "error");
    return;
  }

  const moodOrder = ["happy", "good", "neutral", "tired", "sad", "angry"];
  const labels = moodOrder.map((key) => MOOD_CATEGORIES[key].label);
  const values = moodOrder.map((key) => stats.counts[key] || 0);
  const totalValue = values.reduce((sum, count) => sum + count, 0);
  const bgColors = moodOrder.map((key) => MOOD_CATEGORIES[key].chartColor);
  const borderColors = moodOrder.map((key) => MOOD_CATEGORIES[key].chartBorder);

  const sharedFont = {
    family: "Nunito, system-ui, sans-serif",
    color: "#29204F"
  };

  const sharedTooltip = {
    backgroundColor: "#FFFFFF",
    titleColor: "#29204F",
    bodyColor: "#574B84",
    borderColor: "#B99AEF",
    borderWidth: 1.5,
    padding: 12,
    cornerRadius: 12,
    displayColors: true,
    boxPadding: 5,
    titleFont: { family: sharedFont.family, size: 13, weight: "700" },
    bodyFont: { family: sharedFont.family, size: 12.5, weight: "600" }
  };

  // 1. Doughnut Chart (Mood Distribution)
  const doughnutCanvas = document.getElementById("moodDoughnutChart");
  if (doughnutCanvas) {
    activeChartInstances.doughnut = new Chart(doughnutCanvas, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: bgColors,
            borderColor: borderColors,
            borderWidth: 2,
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: sharedFont.color,
              padding: 18,
              usePointStyle: true,
              pointStyle: "circle",
              boxWidth: 10,
              boxHeight: 10,
              font: { family: sharedFont.family, size: 12.5, weight: "600" }
            }
          },
          tooltip: {
            ...sharedTooltip,
            callbacks: {
              label: (context) => {
                const count = context.raw || 0;
                const pct = totalValue > 0 ? Math.round((count / totalValue) * 100) : 0;
                const moodInfo = MOOD_CATEGORIES[moodOrder[context.dataIndex]];
                return ` ${moodInfo.emoji} ${moodInfo.label}: ${count} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }

  // 2. Bar Chart (Mood Frequency)
  const barCanvas = document.getElementById("moodBarChart");
  if (barCanvas) {
    activeChartInstances.bar = new Chart(barCanvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Check-ins",
            data: values,
            backgroundColor: bgColors,
            borderColor: borderColors,
            borderWidth: 2,
            borderRadius: 12,
            borderSkipped: false,
            maxBarThickness: 48
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...sharedTooltip,
            callbacks: {
              label: (context) => {
                const count = context.raw || 0;
                const moodInfo = MOOD_CATEGORIES[moodOrder[context.dataIndex]];
                return ` ${moodInfo.emoji} ${count} ${count === 1 ? "check-in" : "check-ins"}`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            border: { display: false },
            ticks: {
              stepSize: 1,
              precision: 0,
              color: "#6D6295",
              padding: 8,
              font: { family: sharedFont.family, size: 12, weight: "600" }
            },
            grid: { color: "rgba(185, 154, 239, 0.2)", tickLength: 0 }
          },
          x: {
            border: { display: false },
            ticks: {
              color: sharedFont.color,
              padding: 6,
              font: { family: sharedFont.family, size: 12.5, weight: "700" }
            },
            grid: { display: false }
          }
        }
      }
    });
  }

  // 3. Line Chart (Mood Trends Over Time — 6 distinct categorical mood levels)
  const trendCanvas = document.getElementById("moodTrendChart");
  if (trendCanvas) {
    const trendEntries = stats.trend || [];
    activeChartInstances.line = new Chart(
      trendCanvas,
      buildMoodTrendChartConfig(trendEntries, sharedFont, sharedTooltip)
    );
  }
}
