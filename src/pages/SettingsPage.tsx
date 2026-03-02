import { useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BUDGET_OPTIONS,
  INTEREST_OPTIONS,
  MAX_DRIVE_OPTIONS,
  MOBILITY_OPTIONS,
  OUTING_DURATION_OPTIONS,
  VIBE_OPTIONS,
} from "../lib/constants";
import { generateDeck, saveProfile } from "../lib/api";
import { useAuthSession } from "../hooks/useAuthSession";
import { useProfile } from "../hooks/useProfile";
import { queryClient } from "../lib/queryClient";
import type { PreferencesJson } from "../lib/types";

const schema = z.object({
  fullName: z.string().min(2),
  maxDriveMinutes: z.coerce.number(),
  maxOutingDuration: z.enum(["1-2h", "half-day", "full-day"]),
  budget: z.enum(["free", "$", "$$", "$$$"]),
  interests: z.array(z.string()).min(1),
  mobility: z.array(z.enum(["low walking", "stairs ok", "wheelchair friendly"])).min(1),
  kidsAges: z.string().optional(),
  vibe: z.enum(["calm", "playful", "adventurous", "educational"]),
});

type SettingsValues = z.infer<typeof schema>;

export function SettingsPage() {
  const { session } = useAuthSession();
  const userId = session?.user.id;
  const profileQuery = useProfile(userId);

  const {
    register,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<SettingsValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      maxDriveMinutes: 45,
      maxOutingDuration: "1-2h",
      budget: "$$",
      interests: ["nature"],
      mobility: ["low walking"],
      kidsAges: "",
      vibe: "calm",
    },
  });

  useEffect(() => {
    if (!profileQuery.data) return;
    const prefs = profileQuery.data.preferences_json;

    reset({
      fullName: profileQuery.data.full_name || "",
      maxDriveMinutes: prefs.maxDriveMinutes,
      maxOutingDuration: prefs.maxOutingDuration,
      budget: prefs.budget,
      interests: prefs.interests,
      mobility: prefs.mobility,
      kidsAges: prefs.kidsAges || "",
      vibe: prefs.vibe,
    });
  }, [profileQuery.data, reset]);

  const saveMutation = useMutation({
    mutationFn: async (values: SettingsValues) => {
      if (!userId || !profileQuery.data) throw new Error("Missing profile context");

      const preferences: PreferencesJson = {
        ...profileQuery.data.preferences_json,
        maxDriveMinutes: values.maxDriveMinutes,
        maxOutingDuration: values.maxOutingDuration,
        budget: values.budget,
        interests: values.interests,
        mobility: values.mobility,
        kidsAges: values.kidsAges,
        vibe: values.vibe,
      };

      await saveProfile({
        userId,
        fullName: values.fullName,
        homeCity: profileQuery.data.home_city,
        homeState: profileQuery.data.home_state,
        homeZip: profileQuery.data.home_zip || undefined,
        childCity: profileQuery.data.child_city,
        childState: profileQuery.data.child_state,
        childZip: profileQuery.data.child_zip || undefined,
        preferences,
        onboardingComplete: true,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Missing user context");
      await generateDeck(userId, "Regenerated Deck");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
    },
  });

  function toggleArray(field: "interests" | "mobility", value: string) {
    const current = watch(field) as string[];
    const next = current.includes(value)
      ? current.filter((entry) => entry !== value)
      : [...current, value];

    setValue(field, next as never, { shouldValidate: true });
  }

  if (profileQuery.isLoading) {
    return <p className="text-sm text-slate-600">Loading settings...</p>;
  }

  if (!profileQuery.data) {
    return <p className="text-sm text-rose-700">Profile not found.</p>;
  }

  const interests = watch("interests");
  const mobility = watch("mobility");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
      <p className="text-sm text-slate-600">Edit preferences and regenerate your deck.</p>

      <form onSubmit={handleSubmit((values) => saveMutation.mutate(values))} className="card space-y-5">
        <div>
          <label className="label">Full name</label>
          <input className="input" {...register("fullName")} />
          {errors.fullName && <p className="text-xs text-rose-600">{errors.fullName.message}</p>}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Max drive</label>
            <select className="input" {...register("maxDriveMinutes", { valueAsNumber: true })}>
              {MAX_DRIVE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} minutes
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Max outing duration</label>
            <select className="input" {...register("maxOutingDuration")}>
              {OUTING_DURATION_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Budget</label>
            <select className="input" {...register("budget")}>
              {BUDGET_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Vibe</label>
            <select className="input" {...register("vibe")}>
              {VIBE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="label">Kids ages</label>
            <input className="input" {...register("kidsAges")} />
          </div>
        </div>

        <div>
          <p className="label">Mobility</p>
          <div className="flex flex-wrap gap-2">
            {MOBILITY_OPTIONS.map((option) => {
              const selected = mobility.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  className={selected ? "btn bg-brand-600 text-white" : "btn-secondary"}
                  onClick={() => toggleArray("mobility", option)}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="label">Interests</p>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((option) => {
              const selected = interests.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  className={selected ? "btn bg-brand-600 text-white" : "btn-secondary"}
                  onClick={() => toggleArray("interests", option)}
                >
                  {option}
                </button>
              );
            })}
          </div>
          {errors.interests && <p className="mt-1 text-xs text-rose-600">Select at least one interest.</p>}
        </div>

        {saveMutation.error && <p className="text-sm text-rose-600">{(saveMutation.error as Error).message}</p>}

        <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
          <button type="submit" className="btn-primary" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : "Save settings"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => regenerateMutation.mutate()}
            disabled={regenerateMutation.isPending}
          >
            {regenerateMutation.isPending ? "Regenerating..." : "Save + Regenerate deck"}
          </button>
        </div>
      </form>
    </div>
  );
}
