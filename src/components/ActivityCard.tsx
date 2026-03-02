import { Link } from "react-router-dom";
import type { Activity, DeckItem } from "../lib/types";
import { toTitleCase } from "../lib/utils";

interface ActivityCardProps {
  item: DeckItem & { activity: Activity };
  onSave: () => void;
  onSkip: () => void;
  onDone: () => void;
  onPlan: () => void;
}

export function ActivityCard({ item, onSave, onSkip, onDone, onPlan }: ActivityCardProps) {
  const activity = item.activity;

  return (
    <article className="card space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{activity.title}</h3>
          <p className="mt-1 text-sm text-slate-600">{activity.summary}</p>
        </div>
        <span className="pill">#{item.rank}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="pill">{toTitleCase(activity.category)}</span>
        <span className="pill">{toTitleCase(activity.time_commitment)}</span>
        <span className="pill">Drive {activity.est_drive_minutes ?? "?"}m</span>
        <span className="pill">Cost {activity.cost_level}</span>
        <span className="pill">Status {toTitleCase(item.status)}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary" onClick={onSave}>
          Save
        </button>
        <button type="button" className="btn-secondary" onClick={onPlan}>
          Plan
        </button>
        <button type="button" className="btn-danger" onClick={onSkip}>
          Skip
        </button>
        <button type="button" className="btn-primary" onClick={onDone}>
          Done
        </button>
        <Link to={`/activity/${item.id}`} className="btn-secondary ml-auto">
          View details
        </Link>
      </div>
    </article>
  );
}
