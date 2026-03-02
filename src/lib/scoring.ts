import type {
  Activity,
  CostLevel,
  DeckItem,
  PreferencesJson,
  Review,
  UserSignals,
} from "./types";
import { budgetValue } from "./utils";

interface ScoreContext {
  preferences: PreferencesJson;
  signals: UserSignals;
}

const commitmentToMinutes = {
  easy: 90,
  medium: 150,
  hard: 240,
} as const;

const outingMaxMinutes = {
  "1-2h": 120,
  "half-day": 240,
  "full-day": 420,
} as const;

function budgetMatchPoints(activityCost: CostLevel, preferredBudget: CostLevel) {
  const distance = Math.abs(budgetValue(activityCost) - budgetValue(preferredBudget));
  if (distance === 0) return 10;
  if (distance === 1) return 4;
  return -6;
}

function accessibilityPoints(activityTags: string[] | null, preferences: PreferencesJson) {
  if (!activityTags?.length) return 0;
  let score = 0;
  for (const mobility of preferences.mobility) {
    if (activityTags.some((tag) => tag.toLowerCase().includes(mobility.toLowerCase()))) {
      score += 5;
    }
  }
  return score;
}

function proximityPoints(estDriveMinutes: number | null, maxDrive: number) {
  if (!estDriveMinutes) return 0;
  if (estDriveMinutes <= maxDrive / 2) return 14;
  if (estDriveMinutes <= maxDrive) return 8;
  if (estDriveMinutes <= maxDrive + 20) return -3;
  return -12;
}

function timeCommitmentPoints(activity: Activity, prefs: PreferencesJson) {
  const targetMax = outingMaxMinutes[prefs.maxOutingDuration];
  const activityMinutes = activity.est_duration_minutes ?? commitmentToMinutes[activity.time_commitment];
  if (activityMinutes <= targetMax) return 8;
  if (activityMinutes <= targetMax + 60) return 2;
  return -8;
}

function noveltyPoints(activityId: string, recentlyShownIds: Set<string>) {
  return recentlyShownIds.has(activityId) ? -15 : 8;
}

function feedbackPoints(activity: Activity, signals: UserSignals) {
  const avg = signals.categoryAvg[activity.category] ?? 0;
  const againPct = signals.categoryWouldDoAgainPct[activity.category] ?? 0;
  const skipPenalty = signals.categorySkipPenalty[activity.category] ?? 0;

  let score = 0;
  if (avg >= 4.3) score += 14;
  if (avg >= 3.8 && avg < 4.3) score += 8;
  if (avg > 0 && avg < 3) score -= 12;

  score += againPct * 10;
  score -= skipPenalty * 8;
  return score;
}

export function buildUserSignals(
  reviews: Review[],
  recentDeckItems: Array<Pick<DeckItem, "activity_id">>,
  activityById: Record<string, Activity>
): UserSignals {
  const categoryRatings: Record<string, number[]> = {};
  const categoryWouldAgain: Record<string, { yes: number; total: number }> = {};
  const categorySkips: Record<string, { skipped: number; total: number }> = {};

  for (const review of reviews) {
    const activity = activityById[review.activity_id];
    if (!activity) continue;

    categoryRatings[activity.category] = categoryRatings[activity.category] || [];
    categoryRatings[activity.category].push(review.grandparent_rating);

    categoryWouldAgain[activity.category] = categoryWouldAgain[activity.category] || {
      yes: 0,
      total: 0,
    };
    categoryWouldAgain[activity.category].total += 1;
    if (review.would_do_again) {
      categoryWouldAgain[activity.category].yes += 1;
    }

    categorySkips[activity.category] = categorySkips[activity.category] || {
      skipped: 0,
      total: 0,
    };
    categorySkips[activity.category].total += 1;
    if (!review.did_happen || review.grandparent_rating <= 2) {
      categorySkips[activity.category].skipped += 1;
    }
  }

  const categoryAvg: Record<string, number> = {};
  const categoryWouldDoAgainPct: Record<string, number> = {};
  const categorySkipPenalty: Record<string, number> = {};

  for (const [category, ratings] of Object.entries(categoryRatings)) {
    categoryAvg[category] = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
  }

  for (const [category, value] of Object.entries(categoryWouldAgain)) {
    categoryWouldDoAgainPct[category] = value.total ? value.yes / value.total : 0;
  }

  for (const [category, value] of Object.entries(categorySkips)) {
    categorySkipPenalty[category] = value.total ? value.skipped / value.total : 0;
  }

  return {
    categoryAvg,
    categoryWouldDoAgainPct,
    categorySkipPenalty,
    recentlyShownActivityIds: new Set(recentDeckItems.map((item) => item.activity_id)),
  };
}

export function scoreActivity(activity: Activity, context: ScoreContext) {
  const { preferences, signals } = context;
  const interests = preferences.interests.map((value) => value.toLowerCase());
  const interestMatch = interests.includes(activity.category.toLowerCase()) ? 15 : -2;

  const score =
    50 +
    interestMatch +
    timeCommitmentPoints(activity, preferences) +
    budgetMatchPoints(activity.cost_level, preferences.budget) +
    accessibilityPoints(activity.accessibility_tags, preferences) +
    proximityPoints(activity.est_drive_minutes, preferences.maxDriveMinutes) +
    noveltyPoints(activity.id, signals.recentlyShownActivityIds) +
    feedbackPoints(activity, signals);

  return score;
}
