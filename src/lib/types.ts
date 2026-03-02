export type CostLevel = "free" | "$" | "$$" | "$$$";
export type TimeCommitment = "easy" | "medium" | "hard";
export type DeckItemStatus = "saved" | "planned" | "done" | "skipped";

export type AvailabilityWindow = "morning" | "afternoon" | "evening";
export type OutingDuration = "1-2h" | "half-day" | "full-day";
export type MobilityOption = "low walking" | "stairs ok" | "wheelchair friendly";
export type Vibe = "calm" | "playful" | "adventurous" | "educational";

export interface PreferencesJson {
  availability: {
    days: string[];
    window: AvailabilityWindow;
  };
  maxDriveMinutes: number;
  maxOutingDuration: OutingDuration;
  mobility: MobilityOption[];
  budget: CostLevel;
  interests: string[];
  kidsAges?: string;
  vibe: Vibe;
  signals?: {
    generatedDeckCount?: number;
    lastReviewAt?: string;
  };
}

export interface Profile {
  id: string;
  full_name: string | null;
  role: "grandparent";
  home_city: string;
  home_state: string;
  home_zip: string | null;
  child_city: string;
  child_state: string;
  child_zip: string | null;
  preferences_json: PreferencesJson;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  title: string;
  summary: string;
  location_city: string;
  location_state: string;
  venue_name: string | null;
  category: string;
  time_commitment: TimeCommitment;
  est_duration_minutes: number | null;
  est_drive_minutes: number | null;
  cost_level: CostLevel;
  accessibility_tags: string[] | null;
  source_type: "seed" | "research_bot" | "manual";
  source_url: string | null;
  raw_payload: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface Deck {
  id: string;
  user_id: string;
  name: string;
  generated_at: string;
  generation_params: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DeckItem {
  id: string;
  deck_id: string;
  activity_id: string;
  rank: number;
  status: DeckItemStatus;
  scheduled_for: string | null;
  activity?: Activity;
}

export interface Review {
  id: string;
  user_id: string;
  activity_id: string;
  deck_item_id: string | null;
  did_happen: boolean;
  grandparent_rating: number;
  kid_rating: number | null;
  effort_rating: "easy" | "ok" | "hard";
  notes: string | null;
  would_do_again: boolean;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface ActivitySeedInput {
  title: string;
  summary: string;
  location_city: string;
  location_state: string;
  venue_name: string | null;
  category: string;
  time_commitment: TimeCommitment;
  est_duration_minutes: number | null;
  est_drive_minutes: number | null;
  cost_level: CostLevel;
  accessibility_tags: string[];
  source_type: "seed" | "research_bot" | "manual";
  source_url: string | null;
  raw_payload?: Record<string, unknown>;
}

export interface GenerateActivitiesParams {
  grandparentCity: string;
  grandparentState: string;
  childCity: string;
  childState: string;
  maxDriveMinutes: number;
  interests: string[];
}

export interface UserSignals {
  categoryAvg: Record<string, number>;
  categoryWouldDoAgainPct: Record<string, number>;
  categorySkipPenalty: Record<string, number>;
  recentlyShownActivityIds: Set<string>;
}
