/* ==========================================================================
   MINDORA — MOOD STATISTICS PAGE (Page 8)
   Dynamically computes mood metrics exclusively from Mood Check-in records
   (never from journal entries) and renders Doughnut, Bar, and Line charts
   using Chart.js with 7 / 30 / 90-day period filters.
   ========================================================================== */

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
 * Dynamically calculates mood totals, distribution, top mood, and trend series
 * for the selected lookback window (7, 30, or 90 days).
 */
function calculateMoodStatistics(userId, periodDays) {
  const allUserCheckins = getUserMoodCheckins(userId);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - (periodDays - 1));
  const cutoffKey = toDateKey(cutoffDate);

  // Filter mood check-ins strictly inside the selected date range.
  const filteredCheckins = allUserCheckins
    .filter((entry) => entry.date >= cutoffKey)
    .sort((a, b) => a.date.localeCompare(b.date));

  const counts = {
    happy: 0,
    good: 0,
    neutral: 0,
    tired: 0,
    sad: 0
  };

  filteredCheckins.forEach((entry) => {
    if (Object.prototype.hasOwnProperty.call(counts, entry.mood)) {
      counts[entry.mood] += 1;
    }
  });

  // Find the most frequently recorded mood dynamically.
  let topMoodKey = null;
  let topCount = 0;
  Object.entries(counts).forEach(([moodKey, count]) => {
    if (count > topCount) {
      topCount = count;
      topMoodKey = moodKey;
    }
  });

  const totalCheckins = filteredCheckins.length;
  const calmPositiveCount = counts.happy + counts.good;
  const positiveShare =
    totalCheckins > 0 ? Math.round((calmPositiveCount / totalCheckins) * 100) : 0;

  return {
    totalCheckins,
    counts,
    topMood: topMoodKey ? MOOD_CATEGORIES[topMoodKey] : null,
    topMoodCount: topCount,
    positiveShare,
    chronologicalEntries: filteredCheckins
  };
}

/**
 * Renders the Mood Statistics page (#page-statistics).
 */
function renderStatisticsPage() {
  const container = document.getElementById("page-statistics");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  destroyExistingCharts();

  const stats = calculateMoodStatistics(currentUser.id, selectedStatsPeriodDays);
  const periods = [7, 30, 90];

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
      stats.totalCheckins === 0
        ? `
          <div class="empty-state">
            <div class="empty-state-emoji" aria-hidden="true">📊</div>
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
              <div class="stat-kpi-value">${stats.totalCheckins}</div>
              <span class="stat-kpi-subtext">Recorded in the last ${selectedStatsPeriodDays} days</span>
            </article>

            <article class="card stat-kpi-card stat-kpi-card--blue">
              <span class="stat-kpi-label">Most Frequent Mood</span>
              <div class="stat-kpi-value">
                <span>${stats.topMood ? stats.topMood.emoji : "—"}</span>
                <span>${stats.topMood ? escapeHtml(stats.topMood.label) : "None"}</span>
              </div>
              <span class="stat-kpi-subtext">
                ${stats.topMood ? `${stats.topMoodCount} check-ins (${Math.round((stats.topMoodCount / stats.totalCheckins) * 100)}%)` : ""}
              </span>
            </article>

            <article class="card stat-kpi-card stat-kpi-card--lavender">
              <span class="stat-kpi-label">Happy & Good Days</span>
              <div class="stat-kpi-value">${stats.positiveShare}%</div>
              <span class="stat-kpi-subtext">${stats.counts.happy + stats.counts.good} uplifting or steady days</span>
            </article>
          </div>

          <div class="charts-grid">
            <article class="card chart-card">
              <div>
                <h2 class="chart-card-title">Mood Distribution</h2>
                <p class="chart-card-subtitle">Share of each mood across your check-ins</p>
              </div>
              <div class="chart-canvas-wrap">
                <canvas id="moodDoughnutChart" aria-label="Mood distribution doughnut chart"></canvas>
              </div>
            </article>

            <article class="card chart-card">
              <div>
                <h2 class="chart-card-title">Mood Frequency</h2>
                <p class="chart-card-subtitle">How many times each mood was recorded</p>
              </div>
              <div class="chart-canvas-wrap">
                <canvas id="moodBarChart" aria-label="Mood frequency bar chart"></canvas>
              </div>
            </article>

            <article class="card chart-card chart-card--wide">
              <div>
                <h2 class="chart-card-title">Mood Trends Over Time</h2>
                <p class="chart-card-subtitle">Your emotional rhythm from Sad (1) to Happy (5)</p>
              </div>
              <div class="chart-canvas-wrap chart-canvas-wrap--tall">
                <canvas id="moodTrendChart" aria-label="Mood trends line chart"></canvas>
              </div>
            </article>
          </div>
        `
    }
  `;

  // Wire period filter buttons (7 / 30 / 90 days).
  container.querySelectorAll("[data-stats-period]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedStatsPeriodDays = Number(button.getAttribute("data-stats-period"));
      renderStatisticsPage();
    });
  });

  if (stats.totalCheckins > 0) {
    renderStatisticsCharts(stats);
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

  const moodOrder = ["happy", "good", "neutral", "tired", "sad"];
  const labels = moodOrder.map((key) => `${MOOD_CATEGORIES[key].emoji} ${MOOD_CATEGORIES[key].label}`);
  const values = moodOrder.map((key) => stats.counts[key]);
  const bgColors = moodOrder.map((key) => MOOD_CATEGORIES[key].chartColor);
  const borderColors = moodOrder.map((key) => MOOD_CATEGORIES[key].chartBorder);

  const sharedFont = {
    family: "Inter, DM Sans, system-ui, sans-serif",
    color: "#484451"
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
        cutout: "62%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: sharedFont.color,
              padding: 16,
              usePointStyle: true,
              font: { family: sharedFont.family, size: 12 }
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
            borderRadius: 10,
            maxBarThickness: 54
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: "#88838F",
              font: { family: sharedFont.family }
            },
            grid: { color: "#ECE7EE" }
          },
          x: {
            ticks: {
              color: sharedFont.color,
              font: { family: sharedFont.family, size: 12 }
            },
            grid: { display: false }
          }
        }
      }
    });
  }

  // 3. Line Chart (Mood Trends Over Time)
  const trendCanvas = document.getElementById("moodTrendChart");
  if (trendCanvas) {
    const trendLabels = stats.chronologicalEntries.map((entry) => formatShortDate(entry.date));
    const trendValues = stats.chronologicalEntries.map((entry) => MOOD_CATEGORIES[entry.mood].score);

    activeChartInstances.line = new Chart(trendCanvas, {
      type: "line",
      data: {
        labels: trendLabels,
        datasets: [
          {
            label: "Daily Mood",
            data: trendValues,
            borderColor: "#7C67A8",
            backgroundColor: "rgba(232, 223, 245, 0.45)",
            pointBackgroundColor: stats.chronologicalEntries.map(
              (entry) => MOOD_CATEGORIES[entry.mood].chartBorder
            ),
            pointBorderColor: "#FFFCFA",
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.35,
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
            callbacks: {
              label: (context) => {
                const entry = stats.chronologicalEntries[context.dataIndex];
                const moodInfo = MOOD_CATEGORIES[entry.mood];
                return ` ${moodInfo.emoji} ${moodInfo.label}`;
              }
            }
          }
        },
        scales: {
          y: {
            min: 1,
            max: 5,
            ticks: {
              stepSize: 1,
              color: "#88838F",
              callback: (value) => {
                const map = {
                  1: "😢 Sad",
                  2: "😔 Tired",
                  3: "😐 Neutral",
                  4: "🙂 Good",
                  5: "😄 Happy"
                };
                return map[value] || value;
              }
            },
            grid: { color: "#ECE7EE" }
          },
          x: {
            ticks: {
              maxTicksLimit: 8,
              color: "#88838F"
            },
            grid: { display: false }
          }
        }
      }
    });
  }
}
