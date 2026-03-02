import type {
  AvailabilityWindow,
  CostLevel,
  MobilityOption,
  OutingDuration,
  Vibe,
} from "./types";

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const AVAILABILITY_WINDOWS: AvailabilityWindow[] = [
  "morning",
  "afternoon",
  "evening",
];

export const MAX_DRIVE_OPTIONS = [15, 30, 45, 60, 90, 120];
export const OUTING_DURATION_OPTIONS: OutingDuration[] = ["1-2h", "half-day", "full-day"];
export const MOBILITY_OPTIONS: MobilityOption[] = [
  "low walking",
  "stairs ok",
  "wheelchair friendly",
];
export const BUDGET_OPTIONS: CostLevel[] = ["free", "$", "$$", "$$$"];
export const INTEREST_OPTIONS = [
  "nature",
  "museums",
  "crafts",
  "sports",
  "food",
  "animals",
  "trains",
  "history",
  "indoor",
  "outdoor",
  "science",
  "music",
];
export const VIBE_OPTIONS: Vibe[] = ["calm", "playful", "adventurous", "educational"];
