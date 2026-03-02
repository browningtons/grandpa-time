export type TimeCommitment = "easy" | "medium" | "hard";
export type CostLevel = "free" | "$" | "$$" | "$$$";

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
