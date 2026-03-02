import { useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ActivityCard } from "../components/ActivityCard";
import { fetchLatestDeck, generateDeck, scheduleDeckItem, updateDeckItemStatus } from "../lib/api";
import { queryClient } from "../lib/queryClient";
import { useAuthSession } from "../hooks/useAuthSession";

export function DashboardPage() {
  const navigate = useNavigate();
  const { session } = useAuthSession();
  const userId = session?.user.id;

  const deckQuery = useQuery({
    queryKey: ["latest-deck", userId],
    queryFn: async () => fetchLatestDeck(userId as string),
    enabled: Boolean(userId),
  });

  const regenerateDeck = useMutation({
    mutationFn: async () => generateDeck(userId as string),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ deckItemId, status }: { deckItemId: string; status: "saved" | "skipped" | "done" }) => {
      await updateDeckItemStatus(deckItemId, status);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
    },
  });

  const planMutation = useMutation({
    mutationFn: async ({ deckItemId, scheduledFor }: { deckItemId: string; scheduledFor: string }) => {
      await scheduleDeckItem(deckItemId, scheduledFor);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
    },
  });

  const grouped = useMemo(() => {
    const items = deckQuery.data?.items || [];
    return {
      planned: items.filter((item) => item.status === "planned"),
      saved: items.filter((item) => item.status === "saved"),
      done: items.filter((item) => item.status === "done"),
      skipped: items.filter((item) => item.status === "skipped"),
    };
  }, [deckQuery.data]);

  if (deckQuery.isLoading) {
    return <p className="text-sm text-slate-600">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-6">
      <section className="card flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Activity Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {deckQuery.data?.deck
              ? `${deckQuery.data.deck.name} · Generated ${new Date(
                  deckQuery.data.deck.generated_at
                ).toLocaleString()}`
              : "No deck generated yet."}
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => regenerateDeck.mutate()}
          disabled={regenerateDeck.isPending || !userId}
        >
          {regenerateDeck.isPending ? "Regenerating..." : "Generate New Deck"}
        </button>
      </section>

      {!deckQuery.data?.items.length && (
        <section className="card">
          <p className="text-sm text-slate-700">Generate your first deck to see activity cards.</p>
        </section>
      )}

      {grouped.saved.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Suggested this cycle</h2>
          <div className="space-y-3">
            {grouped.saved.map((item) => (
              <ActivityCard
                key={item.id}
                item={item}
                onSave={() => statusMutation.mutate({ deckItemId: item.id, status: "saved" })}
                onSkip={() => statusMutation.mutate({ deckItemId: item.id, status: "skipped" })}
                onDone={() => navigate(`/review/${item.id}`)}
                onPlan={() => {
                  const date = window.prompt("Plan date (YYYY-MM-DD)", item.scheduled_for || "");
                  if (!date) return;
                  planMutation.mutate({ deckItemId: item.id, scheduledFor: date });
                }}
              />
            ))}
          </div>
        </section>
      )}

      {grouped.planned.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Planned</h2>
          <div className="space-y-3">
            {grouped.planned.map((item) => (
              <ActivityCard
                key={item.id}
                item={item}
                onSave={() => statusMutation.mutate({ deckItemId: item.id, status: "saved" })}
                onSkip={() => statusMutation.mutate({ deckItemId: item.id, status: "skipped" })}
                onDone={() => navigate(`/review/${item.id}`)}
                onPlan={() => {
                  const date = window.prompt("Plan date (YYYY-MM-DD)", item.scheduled_for || "");
                  if (!date) return;
                  planMutation.mutate({ deckItemId: item.id, scheduledFor: date });
                }}
              />
            ))}
          </div>
        </section>
      )}

      {grouped.done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Completed</h2>
          <div className="space-y-3">
            {grouped.done.map((item) => (
              <ActivityCard
                key={item.id}
                item={item}
                onSave={() => statusMutation.mutate({ deckItemId: item.id, status: "saved" })}
                onSkip={() => statusMutation.mutate({ deckItemId: item.id, status: "skipped" })}
                onDone={() => navigate(`/review/${item.id}`)}
                onPlan={() => {
                  const date = window.prompt("Plan date (YYYY-MM-DD)", item.scheduled_for || "");
                  if (!date) return;
                  planMutation.mutate({ deckItemId: item.id, scheduledFor: date });
                }}
              />
            ))}
          </div>
        </section>
      )}

      {grouped.skipped.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Skipped</h2>
          <div className="space-y-3">
            {grouped.skipped.map((item) => (
              <ActivityCard
                key={item.id}
                item={item}
                onSave={() => statusMutation.mutate({ deckItemId: item.id, status: "saved" })}
                onSkip={() => statusMutation.mutate({ deckItemId: item.id, status: "skipped" })}
                onDone={() => navigate(`/review/${item.id}`)}
                onPlan={() => {
                  const date = window.prompt("Plan date (YYYY-MM-DD)", item.scheduled_for || "");
                  if (!date) return;
                  planMutation.mutate({ deckItemId: item.id, scheduledFor: date });
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
