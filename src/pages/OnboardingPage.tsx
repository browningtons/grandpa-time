import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { generateDeck, saveProfile } from "../lib/api";
import {
  AVAILABILITY_WINDOWS,
  BUDGET_OPTIONS,
  DAYS_OF_WEEK,
  INTEREST_OPTIONS,
  MAX_DRIVE_OPTIONS,
  MOBILITY_OPTIONS,
  OUTING_DURATION_OPTIONS,
  VIBE_OPTIONS,
} from "../lib/constants";
import type { PreferencesJson } from "../lib/types";
import { queryClient } from "../lib/queryClient";
import { useAuthSession } from "../hooks/useAuthSession";
import { useProfile } from "../hooks/useProfile";

const schema = z.object({
  fullName: z.string().min(2),
  homeCity: z.string().min(2),
  homeState: z.string().min(2),
  homeZip: z.string().optional(),
  childCity: z.string().min(2),
  childState: z.string().min(2),
  childZip: z.string().optional(),
  availabilityDays: z.array(z.string()).min(1),
  availabilityWindow: z.enum(["morning", "afternoon", "evening"]),
  maxDriveMinutes: z.coerce.number().refine((value) => MAX_DRIVE_OPTIONS.includes(value), "Invalid drive time"),
  maxOutingDuration: z.enum(["1-2h", "half-day", "full-day"]),
  mobility: z.array(z.enum(["low walking", "stairs ok", "wheelchair friendly"])).min(1),
  budget: z.enum(["free", "$", "$$", "$$$"]),
  interests: z.array(z.string()).min(1),
  kidsAges: z.string().optional(),
  vibe: z.enum(["calm", "playful", "adventurous", "educational"]),
});

type OnboardingValues = z.infer<typeof schema>;

const defaults: OnboardingValues = {
  fullName: "",
  homeCity: "",
  homeState: "",
  homeZip: "",
  childCity: "",
  childState: "",
  childZip: "",
  availabilityDays: ["Saturday"],
  availabilityWindow: "morning",
  maxDriveMinutes: 45,
  maxOutingDuration: "1-2h",
  mobility: ["low walking"],
  budget: "$$",
  interests: ["nature", "history"],
  kidsAges: "",
  vibe: "calm",
};

export function OnboardingPage() {
  const navigate = useNavigate();
  const { session } = useAuthSession();
  const profileQuery = useProfile(session?.user.id);
  const [step, setStep] = useState(0);

  const {
    register,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  useEffect(() => {
    if (!profileQuery.data) return;
    const prefs = profileQuery.data.preferences_json;

    reset({
      fullName: profileQuery.data.full_name || "",
      homeCity: profileQuery.data.home_city || "",
      homeState: profileQuery.data.home_state || "",
      homeZip: profileQuery.data.home_zip || "",
      childCity: profileQuery.data.child_city || "",
      childState: profileQuery.data.child_state || "",
      childZip: profileQuery.data.child_zip || "",
      availabilityDays: prefs.availability.days || defaults.availabilityDays,
      availabilityWindow: prefs.availability.window || defaults.availabilityWindow,
      maxDriveMinutes: prefs.maxDriveMinutes || defaults.maxDriveMinutes,
      maxOutingDuration: prefs.maxOutingDuration || defaults.maxOutingDuration,
      mobility: prefs.mobility || defaults.mobility,
      budget: prefs.budget || defaults.budget,
      interests: prefs.interests || defaults.interests,
      kidsAges: prefs.kidsAges || "",
      vibe: prefs.vibe || defaults.vibe,
    });
  }, [profileQuery.data, reset]);

  const mutation = useMutation({
    mutationFn: async (values: OnboardingValues) => {
      if (!session?.user.id) throw new Error("Not authenticated");

      const preferences: PreferencesJson = {
        availability: {
          days: values.availabilityDays,
          window: values.availabilityWindow,
        },
        maxDriveMinutes: values.maxDriveMinutes,
        maxOutingDuration: values.maxOutingDuration,
        mobility: values.mobility,
        budget: values.budget,
        interests: values.interests,
        kidsAges: values.kidsAges,
        vibe: values.vibe,
      };

      await saveProfile({
        userId: session.user.id,
        fullName: values.fullName,
        homeCity: values.homeCity,
        homeState: values.homeState,
        homeZip: values.homeZip,
        childCity: values.childCity,
        childState: values.childState,
        childZip: values.childZip,
        preferences,
        onboardingComplete: true,
      });

      await generateDeck(session.user.id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      await queryClient.invalidateQueries({ queryKey: ["latest-deck"] });
      navigate("/dashboard");
    },
  });

  const availabilityDays = watch("availabilityDays");
  const mobility = watch("mobility");
  const interests = watch("interests");

  function toggleFromArray(field: "availabilityDays" | "mobility" | "interests", value: string) {
    const current = watch(field) as string[];
    const next = current.includes(value)
      ? current.filter((entry) => entry !== value)
      : [...current, value];

    setValue(field, next as never, { shouldValidate: true });
  }

  const steps = ["Locations", "Availability", "Preferences", "Finish"];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Onboarding Wizard</h1>
        <p className="text-sm text-slate-600">One setup pass, then generate your first deck.</p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {steps.map((name, index) => (
          <div
            key={name}
            className={`rounded-lg px-2 py-2 text-center text-xs font-semibold ${
              index <= step ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-500"
            }`}
          >
            {name}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="card space-y-5">
        {step === 0 && (
          <section className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="label">Your full name</label>
              <input className="input" {...register("fullName")} />
              {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>}
            </div>

            <div>
              <label className="label">Home city</label>
              <input className="input" {...register("homeCity")} />
            </div>
            <div>
              <label className="label">Home state</label>
              <input className="input" {...register("homeState")} />
            </div>
            <div>
              <label className="label">Home ZIP (optional)</label>
              <input className="input" {...register("homeZip")} />
            </div>

            <div className="md:col-span-2 border-t border-slate-200 pt-3" />

            <div>
              <label className="label">Grandchild city</label>
              <input className="input" {...register("childCity")} />
            </div>
            <div>
              <label className="label">Grandchild state</label>
              <input className="input" {...register("childState")} />
            </div>
            <div>
              <label className="label">Grandchild ZIP (optional)</label>
              <input className="input" {...register("childZip")} />
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="space-y-4">
            <div>
              <p className="label">Days available</p>
              <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map((day) => {
                  const selected = availabilityDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleFromArray("availabilityDays", day)}
                      className={selected ? "btn bg-brand-600 text-white" : "btn-secondary"}
                    >
                      {day.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
              {errors.availabilityDays && (
                <p className="mt-1 text-xs text-rose-600">Pick at least one day.</p>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label">Time window</label>
                <select className="input" {...register("availabilityWindow")}>
                  {AVAILABILITY_WINDOWS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Max drive time</label>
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
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-5">
            <div>
              <p className="label">Mobility and accessibility</p>
              <div className="flex flex-wrap gap-2">
                {MOBILITY_OPTIONS.map((option) => {
                  const selected = mobility.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleFromArray("mobility", option)}
                      className={selected ? "btn bg-brand-600 text-white" : "btn-secondary"}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label">Budget</label>
                <select className="input" {...register("budget")}>
                  {BUDGET_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Favorite vibe</label>
                <select className="input" {...register("vibe")}>
                  {VIBE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="label">Kids ages (optional)</label>
                <input className="input" placeholder="e.g. 6, 9" {...register("kidsAges")} />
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
                      onClick={() => toggleFromArray("interests", option)}
                      className={selected ? "btn bg-brand-600 text-white" : "btn-secondary"}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {errors.interests && <p className="mt-1 text-xs text-rose-600">Pick at least one interest.</p>}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Generate my first deck</h2>
            <p className="text-sm text-slate-600">
              We will save your profile, create your first ranked deck, and open your dashboard.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              <li>Deck size: 12 activities</li>
              <li>Regions: grandchild area, midpoint area, and your area</li>
              <li>Ranking: interests, constraints, distance, and past reviews</li>
            </ul>
          </section>
        )}

        {mutation.error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {(mutation.error as Error).message}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0 || mutation.isPending}
          >
            Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setStep((current) => Math.min(3, current + 1))}
            >
              Continue
            </button>
          ) : (
            <button type="submit" className="btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? "Generating..." : "Generate my first deck"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
