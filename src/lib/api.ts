import { resolveActivityProvider } from "./activityProviders";
import { buildUserSignals, scoreActivity } from "./scoring";
import { hasSupabaseConfig, supabase } from "./supabase";
import type {
  Activity,
  ActivitySeedInput,
  Deck,
  DeckItem,
  DeckItemStatus,
  PreferencesJson,
  Profile,
  Review,
} from "./types";

const DEFAULT_PREFERENCES: PreferencesJson = {
  availability: {
    days: ["Saturday"],
    window: "morning",
  },
  maxDriveMinutes: 45,
  maxOutingDuration: "1-2h",
  mobility: ["low walking"],
  budget: "$$",
  interests: ["nature", "history"],
  vibe: "calm",
};

function requireSupabase() {
  if (!hasSupabaseConfig) {
    throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
  }
}

function keyForActivity(input: Pick<ActivitySeedInput, "title" | "location_city" | "venue_name">) {
  return `${input.title.toLowerCase()}|${input.location_city.toLowerCase()}|${
    input.venue_name?.toLowerCase() || ""
  }`;
}

export async function getOrCreateProfile(userId: string): Promise<Profile> {
  requireSupabase();

  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();

  if (error) {
    throw error;
  }

  if (data) {
    return data as Profile;
  }

  const { data: inserted, error: insertError } = await supabase
    .from("profiles")
    .insert({
      id: userId,
      full_name: null,
      role: "grandparent",
      home_city: "",
      home_state: "",
      home_zip: null,
      child_city: "",
      child_state: "",
      child_zip: null,
      preferences_json: DEFAULT_PREFERENCES,
      onboarding_complete: false,
    })
    .select("*")
    .single();

  if (insertError) {
    throw insertError;
  }

  return inserted as Profile;
}

export async function saveProfile(input: {
  userId: string;
  fullName: string;
  homeCity: string;
  homeState: string;
  homeZip?: string;
  childCity: string;
  childState: string;
  childZip?: string;
  preferences: PreferencesJson;
  onboardingComplete: boolean;
}) {
  requireSupabase();

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: input.userId,
        full_name: input.fullName,
        role: "grandparent",
        home_city: input.homeCity,
        home_state: input.homeState,
        home_zip: input.homeZip || null,
        child_city: input.childCity,
        child_state: input.childState,
        child_zip: input.childZip || null,
        preferences_json: input.preferences,
        onboarding_complete: input.onboardingComplete,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) throw error;
  return data as Profile;
}

export interface DashboardDeck {
  deck: Deck;
  items: Array<DeckItem & { activity: Activity }>;
}

export async function fetchLatestDeck(userId: string): Promise<DashboardDeck | null> {
  requireSupabase();

  const { data, error } = await supabase
    .from("decks")
    .select(
      "id,user_id,name,generated_at,generation_params,created_at,updated_at,deck_items(id,deck_id,activity_id,rank,status,scheduled_for,activities(*))"
    )
    .eq("user_id", userId)
    .order("generated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const rawItems = (data.deck_items || []) as Array<
    DeckItem & { activities: Activity | Activity[] | null }
  >;
  const items = rawItems
    .flatMap((item) => {
      const activity = Array.isArray(item.activities) ? item.activities[0] : item.activities;
      if (!activity) return [];
      return [{ ...item, activity }];
    })
    .sort((a, b) => a.rank - b.rank);

  return {
    deck: {
      id: data.id,
      user_id: data.user_id,
      name: data.name,
      generated_at: data.generated_at,
      generation_params: data.generation_params,
      created_at: data.created_at,
      updated_at: data.updated_at,
    } as Deck,
    items,
  };
}

export async function fetchDeckItem(userId: string, deckItemId: string) {
  requireSupabase();

  const { data, error } = await supabase
    .from("deck_items")
    .select(
      "id,deck_id,activity_id,rank,status,scheduled_for,decks!inner(user_id),activities(*)"
    )
    .eq("id", deckItemId)
    .eq("decks.user_id", userId)
    .single();

  if (error) throw error;

  const activityCandidate = (data as { activities: Activity | Activity[] | null }).activities;
  const activity = Array.isArray(activityCandidate) ? activityCandidate[0] : activityCandidate;
  if (!activity) {
    throw new Error("Activity not found for deck item.");
  }

  return {
    ...(data as DeckItem),
    activity,
  } as DeckItem & { activity: Activity };
}

export async function updateDeckItemStatus(deckItemId: string, status: DeckItemStatus) {
  requireSupabase();

  const { error } = await supabase.from("deck_items").update({ status }).eq("id", deckItemId);
  if (error) throw error;
}

export async function scheduleDeckItem(deckItemId: string, scheduledFor: string) {
  requireSupabase();

  const { error } = await supabase
    .from("deck_items")
    .update({ status: "planned", scheduled_for: scheduledFor })
    .eq("id", deckItemId);

  if (error) throw error;
}

export async function createReview(input: {
  userId: string;
  activityId: string;
  deckItemId: string;
  didHappen: boolean;
  grandparentRating: number;
  kidRating?: number;
  effortRating: "easy" | "ok" | "hard";
  notes?: string;
  wouldDoAgain: boolean;
  tags: string[];
}) {
  requireSupabase();

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      user_id: input.userId,
      activity_id: input.activityId,
      deck_item_id: input.deckItemId,
      did_happen: input.didHappen,
      grandparent_rating: input.grandparentRating,
      kid_rating: input.kidRating || null,
      effort_rating: input.effortRating,
      notes: input.notes || null,
      would_do_again: input.wouldDoAgain,
      tags: input.tags,
    })
    .select("*")
    .single();

  if (error) throw error;

  await updateDeckItemStatus(input.deckItemId, "done");

  const profile = await getOrCreateProfile(input.userId);
  const signalBase = profile.preferences_json.signals || {};

  await supabase
    .from("profiles")
    .update({
      preferences_json: {
        ...profile.preferences_json,
        signals: {
          ...signalBase,
          lastReviewAt: new Date().toISOString(),
        },
      },
    })
    .eq("id", input.userId);

  return data as Review;
}

async function ensureActivities(candidates: ActivitySeedInput[]): Promise<Activity[]> {
  const titles = [...new Set(candidates.map((item) => item.title))];

  const { data: existingRows, error: existingError } = await supabase
    .from("activities")
    .select("*")
    .in("title", titles);

  if (existingError) throw existingError;

  const existing = (existingRows || []) as Activity[];
  const existingMap = new Map(existing.map((item) => [keyForActivity(item), item]));

  const missing = candidates.filter((candidate) => !existingMap.has(keyForActivity(candidate)));

  let inserted: Activity[] = [];
  if (missing.length) {
    const { data: insertedRows, error: insertError } = await supabase
      .from("activities")
      .insert(
        missing.map((item) => ({
          ...item,
          raw_payload: item.raw_payload || {},
        }))
      )
      .select("*");

    // If RLS blocks client inserts (expected in production), continue with seeded rows already in DB.
    if (!insertError) {
      inserted = (insertedRows || []) as Activity[];
    }
  }

  const resolved = [...existing, ...inserted].filter((item) =>
    candidates.some((candidate) => keyForActivity(candidate) === keyForActivity(item))
  );

  if (!resolved.length) {
    throw new Error(
      "No activities available in database. Run supabase/seed/activities.sql (or allow admin seeding) first."
    );
  }

  return resolved;
}

async function getRecentDeckItems(userId: string) {
  const { data, error } = await supabase
    .from("deck_items")
    .select("activity_id,decks!inner(user_id,generated_at)")
    .eq("decks.user_id", userId)
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) throw error;
  return (data || []) as Array<Pick<DeckItem, "activity_id">>;
}

async function getUserReviews(userId: string) {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(120);

  if (error) throw error;
  return (data || []) as Review[];
}

export async function generateDeck(userId: string, deckName = "Next 2 Weeks") {
  requireSupabase();

  const profile = await getOrCreateProfile(userId);
  if (!profile.onboarding_complete) {
    throw new Error("Complete onboarding first.");
  }

  const provider = resolveActivityProvider();
  const generated = await provider.generateActivities({
    grandparentCity: profile.home_city,
    grandparentState: profile.home_state,
    childCity: profile.child_city,
    childState: profile.child_state,
    maxDriveMinutes: profile.preferences_json.maxDriveMinutes,
    interests: profile.preferences_json.interests,
  });

  const activities = await ensureActivities(generated);
  const recentDeckItems = await getRecentDeckItems(userId);
  const reviews = await getUserReviews(userId);

  const activityById = Object.fromEntries(activities.map((activity) => [activity.id, activity]));
  const rankingSignals = buildUserSignals(reviews, recentDeckItems, activityById);

  const ranked = activities
    .map((activity) => ({
      activity,
      score: scoreActivity(activity, {
        preferences: profile.preferences_json,
        signals: rankingSignals,
      }),
    }))
    .sort((a, b) => b.score - a.score || a.activity.title.localeCompare(b.activity.title));

  const selected = ranked.slice(0, 12);

  const { data: deck, error: deckError } = await supabase
    .from("decks")
    .insert({
      user_id: userId,
      name: deckName,
      generated_at: new Date().toISOString(),
      generation_params: {
        interests: profile.preferences_json.interests,
        maxDriveMinutes: profile.preferences_json.maxDriveMinutes,
        budget: profile.preferences_json.budget,
        vibe: profile.preferences_json.vibe,
      },
    })
    .select("*")
    .single();

  if (deckError || !deck) throw deckError;

  const { error: deckItemsError } = await supabase.from("deck_items").insert(
    selected.map((entry, index) => ({
      deck_id: deck.id,
      activity_id: entry.activity.id,
      rank: index + 1,
      status: "saved",
      scheduled_for: null,
    }))
  );

  if (deckItemsError) throw deckItemsError;

  const profileSignals = profile.preferences_json.signals || {};
  await supabase
    .from("profiles")
    .update({
      preferences_json: {
        ...profile.preferences_json,
        signals: {
          ...profileSignals,
          generatedDeckCount: (profileSignals.generatedDeckCount || 0) + 1,
        },
      },
    })
    .eq("id", userId);

  return fetchLatestDeck(userId);
}
