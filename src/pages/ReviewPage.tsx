import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createReview, fetchDeckItem } from "../lib/api";
import { useAuthSession } from "../hooks/useAuthSession";
import { queryClient } from "../lib/queryClient";

const schema = z.object({
  didHappen: z.boolean(),
  grandparentRating: z.coerce.number().min(1).max(5),
  wouldDoAgain: z.boolean(),
  kidRating: z.string().optional(),
  effortRating: z.enum(["easy", "ok", "hard"]),
  notes: z.string().optional(),
  tagsText: z.string().optional(),
});

type ReviewValues = z.infer<typeof schema>;

export function ReviewPage() {
  const { deckItemId = "" } = useParams();
  const navigate = useNavigate();
  const { session } = useAuthSession();
  const [step, setStep] = useState(0);
  const userId = session?.user.id;

  const itemQuery = useQuery({
    queryKey: ["deck-item", userId, deckItemId],
    queryFn: () => fetchDeckItem(userId as string, deckItemId),
    enabled: Boolean(userId && deckItemId),
  });

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      didHappen: true,
      grandparentRating: 4,
      wouldDoAgain: true,
      kidRating: "",
      effortRating: "ok",
      notes: "",
      tagsText: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (values: ReviewValues) => {
      if (!userId || !itemQuery.data) throw new Error("Missing activity context");

      const tags = values.tagsText
        ?.split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
      const parsedKidRating =
        values.kidRating && values.kidRating.length > 0 ? Number(values.kidRating) : undefined;

      await createReview({
        userId,
        activityId: itemQuery.data.activity_id,
        deckItemId,
        didHappen: values.didHappen,
        grandparentRating: values.grandparentRating,
        kidRating: Number.isFinite(parsedKidRating) ? parsedKidRating : undefined,
        effortRating: values.effortRating,
        notes: values.notes,
        wouldDoAgain: values.wouldDoAgain,
        tags: tags || [],
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
      navigate("/dashboard");
    },
  });

  if (itemQuery.isLoading) {
    return <p className="text-sm text-slate-600">Loading review...</p>;
  }

  if (!itemQuery.data) {
    return <p className="text-sm text-rose-700">Could not load activity for review.</p>;
  }

  const steps = ["Did it happen?", "Grandparent feedback", "Kid + notes"];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-semibold text-slate-900">Quick Review</h1>
      <p className="text-sm text-slate-600">{itemQuery.data.activity.title}</p>

      <div className="grid grid-cols-3 gap-2">
        {steps.map((label, index) => (
          <div
            key={label}
            className={`rounded-lg px-2 py-2 text-center text-xs font-semibold ${
              index <= step ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-500"
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit((values) => submitMutation.mutate(values))} className="card space-y-4">
        {step === 0 && (
          <div className="space-y-3">
            <p className="label">Did this activity happen?</p>
            <div className="flex gap-2">
              <button
                type="button"
                className={watch("didHappen") ? "btn bg-brand-600 text-white" : "btn-secondary"}
                onClick={() => setValue("didHappen", true)}
              >
                Yes
              </button>
              <button
                type="button"
                className={!watch("didHappen") ? "btn bg-brand-600 text-white" : "btn-secondary"}
                onClick={() => setValue("didHappen", false)}
              >
                No
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="label">Grandparent rating (1-5)</label>
              <input type="range" min={1} max={5} className="w-full" {...register("grandparentRating")} />
              <p className="text-sm text-slate-600">Rating: {watch("grandparentRating")}</p>
              {errors.grandparentRating && (
                <p className="text-xs text-rose-600">{errors.grandparentRating.message}</p>
              )}
            </div>

            <div>
              <label className="label">Effort level</label>
              <select className="input" {...register("effortRating")}>
                <option value="easy">easy</option>
                <option value="ok">ok</option>
                <option value="hard">hard</option>
              </select>
            </div>

            <div>
              <p className="label">Would you do this again?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={watch("wouldDoAgain") ? "btn bg-brand-600 text-white" : "btn-secondary"}
                  onClick={() => setValue("wouldDoAgain", true)}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={!watch("wouldDoAgain") ? "btn bg-brand-600 text-white" : "btn-secondary"}
                  onClick={() => setValue("wouldDoAgain", false)}
                >
                  No
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div>
              <label className="label">Kid rating (optional, 1-5)</label>
              <input className="input" type="number" min={1} max={5} {...register("kidRating")} />
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input min-h-24" {...register("notes")} />
            </div>
            <div>
              <label className="label">Tags (comma separated)</label>
              <input className="input" placeholder="great for 7yo, parking easy" {...register("tagsText")} />
            </div>
          </div>
        )}

        {submitMutation.error && (
          <p className="text-sm text-rose-700">{(submitMutation.error as Error).message}</p>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0 || submitMutation.isPending}
          >
            Back
          </button>

          {step < 2 ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setStep((current) => Math.min(2, current + 1))}
            >
              Continue
            </button>
          ) : (
            <button type="submit" className="btn-primary" disabled={submitMutation.isPending}>
              {submitMutation.isPending ? "Saving..." : "Save review"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
