import { supabase } from "./supabase";
import { seededActivities } from "./seedActivities";
import type { ActivitySeedInput, GenerateActivitiesParams } from "./types";

export interface ActivityProvider {
  generateActivities(params: GenerateActivitiesParams): Promise<ActivitySeedInput[]>;
}

function cityMatchScore(activityCity: string, params: GenerateActivitiesParams) {
  const city = activityCity.toLowerCase();
  const child = params.childCity.toLowerCase();
  const grandparent = params.grandparentCity.toLowerCase();

  if (city === child) return 3;
  if (city === grandparent) return 2;
  return 1;
}

export class LocalSeedActivityProvider implements ActivityProvider {
  async generateActivities(params: GenerateActivitiesParams): Promise<ActivitySeedInput[]> {
    const weighted = seededActivities
      .filter((item) => item.location_state.toLowerCase() === params.childState.toLowerCase())
      .map((item) => ({ item, score: cityMatchScore(item.location_city, params) }))
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));

    return weighted.slice(0, 50).map((entry) => entry.item);
  }
}

export class EdgeResearchBotProvider implements ActivityProvider {
  async generateActivities(params: GenerateActivitiesParams): Promise<ActivitySeedInput[]> {
    const { data, error } = await supabase.functions.invoke("research-bot", {
      body: params,
    });

    if (error || !data?.activities) {
      throw new Error(error?.message || "Failed to load research bot activities");
    }

    return data.activities as ActivitySeedInput[];
  }
}

export function resolveActivityProvider(): ActivityProvider {
  if (import.meta.env.VITE_USE_LOCAL_RESEARCH_STUB === "true") {
    return new LocalSeedActivityProvider();
  }

  return {
    async generateActivities(params) {
      const edgeProvider = new EdgeResearchBotProvider();
      try {
        return await edgeProvider.generateActivities(params);
      } catch {
        const fallback = new LocalSeedActivityProvider();
        return fallback.generateActivities(params);
      }
    },
  };
}
