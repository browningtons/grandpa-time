import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchDeckItem, scheduleDeckItem, updateDeckItemStatus } from "../lib/api";
import { useAuthSession } from "../hooks/useAuthSession";
import { queryClient } from "../lib/queryClient";

export function ActivityDetailPage() {
  const { deckItemId = "" } = useParams();
  const { session } = useAuthSession();
  const navigate = useNavigate();
  const userId = session?.user.id;
  const [scheduledFor, setScheduledFor] = useState("");

  const itemQuery = useQuery({
    queryKey: ["deck-item", userId, deckItemId],
    queryFn: () => fetchDeckItem(userId as string, deckItemId),
    enabled: Boolean(userId && deckItemId),
  });

  const planMutation = useMutation({
    mutationFn: async () => {
      if (!scheduledFor) throw new Error("Pick a date first");
      await scheduleDeckItem(deckItemId, scheduledFor);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["deck-item", userId, deckItemId] });
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (status: "saved" | "skipped" | "done") => updateDeckItemStatus(deckItemId, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["deck-item", userId, deckItemId] });
      await queryClient.invalidateQueries({ queryKey: ["latest-deck", userId] });
    },
  });

  const directionsUrl = useMemo(() => {
    const activity = itemQuery.data?.activity;
    if (!activity) return "#";
    const query = encodeURIComponent(
      `${activity.venue_name || activity.title}, ${activity.location_city}, ${activity.location_state}`
    );
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }, [itemQuery.data]);

  if (itemQuery.isLoading) {
    return <p className="text-sm text-slate-600">Loading activity...</p>;
  }

  if (!itemQuery.data) {
    return (
      <div className="card">
        <p className="text-sm text-slate-700">Activity not found.</p>
        <Link className="btn-secondary mt-3" to="/dashboard">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const { activity } = itemQuery.data;

  return (
    <div className="space-y-5">
      <Link to="/dashboard" className="text-sm text-brand-700 hover:underline">
        ← Back to dashboard
      </Link>

      <section className="card space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">{activity.title}</h1>
          <p className="text-sm text-slate-600">{activity.summary}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="pill">{activity.category}</span>
          <span className="pill">{activity.time_commitment}</span>
          <span className="pill">Drive {activity.est_drive_minutes ?? "?"}m</span>
          <span className="pill">Duration {activity.est_duration_minutes ?? "?"}m</span>
          <span className="pill">Cost {activity.cost_level}</span>
          <span className="pill">Status {itemQuery.data.status}</span>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          <p>
            <strong>Location:</strong> {activity.venue_name || activity.title}, {activity.location_city}, {" "}
            {activity.location_state}
          </p>
          <p>
            <strong>Accessibility tags:</strong> {activity.accessibility_tags?.join(", ") || "No accessibility notes yet."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a href={directionsUrl} target="_blank" rel="noreferrer" className="btn-secondary">
            Open directions
          </a>
          <button className="btn-secondary" onClick={() => statusMutation.mutate("saved")}>
            Save
          </button>
          <button className="btn-danger" onClick={() => statusMutation.mutate("skipped")}>
            Skip
          </button>
          <button className="btn-primary" onClick={() => navigate(`/review/${deckItemId}`)}>
            Done + review
          </button>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Plan this activity</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="date"
            className="input max-w-xs"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
          />
          <button className="btn-primary" onClick={() => planMutation.mutate()} disabled={planMutation.isPending}>
            {planMutation.isPending ? "Saving..." : "Plan this"}
          </button>
        </div>
        {planMutation.error && (
          <p className="text-sm text-rose-600">{(planMutation.error as Error).message}</p>
        )}
      </section>
    </div>
  );
}
