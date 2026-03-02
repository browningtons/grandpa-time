import { seededActivities } from "./seed.ts";
import type { ActivitySeedInput, GenerateActivitiesParams } from "./types.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ActivityResearchProvider {
  generateActivities(params: GenerateActivitiesParams): Promise<ActivitySeedInput[]>;
}

class SeedResearchProvider implements ActivityResearchProvider {
  async generateActivities(params: GenerateActivitiesParams): Promise<ActivitySeedInput[]> {
    const childCity = params.childCity.toLowerCase();
    const grandparentCity = params.grandparentCity.toLowerCase();

    const weighted = seededActivities
      .filter((item) => item.location_state.toLowerCase() === params.childState.toLowerCase())
      .map((item) => {
        let locationScore = 1;
        const city = item.location_city.toLowerCase();
        if (city === childCity) locationScore = 3;
        if (city === grandparentCity) locationScore = 2;

        const interestMatch = params.interests.some(
          (interest) => interest.toLowerCase() === item.category.toLowerCase()
        )
          ? 2
          : 0;

        const driveFit = item.est_drive_minutes && item.est_drive_minutes <= params.maxDriveMinutes ? 2 : 0;
        return { item, score: locationScore + interestMatch + driveFit };
      })
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));

    return weighted.slice(0, 50).map((entry) => ({ ...entry.item, source_type: "research_bot" }));
  }
}

const provider = new SeedResearchProvider();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const params = (await req.json()) as GenerateActivitiesParams;
    const activities = await provider.generateActivities(params);

    return new Response(JSON.stringify({ activities }), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 400,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  }
});
