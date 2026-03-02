import { Link } from "react-router-dom";

export function LandingPage() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-4 py-10">
      <div className="grid gap-10 md:grid-cols-2 md:items-center">
        <section className="space-y-5">
          <p className="inline-flex rounded-full bg-brand-100 px-3 py-1 text-sm font-medium text-brand-700">
            MVP v0.1
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">
            Build better grandparent-kid memories every week.
          </h1>
          <p className="text-base text-slate-600">
            GrandpaTime generates local activity cards, nudges follow-through, and learns what your family actually enjoys.
          </p>
          <div className="flex items-center gap-3">
            <Link to="/auth" className="btn-primary">
              Get started
            </Link>
            <a href="#how-it-works" className="btn-secondary">
              How it works
            </a>
          </div>
        </section>

        <section className="card space-y-4" id="how-it-works">
          <h2 className="text-lg font-semibold">MVP flow</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>Onboard once with location, preferences, and constraints.</li>
            <li>Generate a ranked activity deck for the next 2 weeks.</li>
            <li>Save, plan, skip, or complete activities with quick actions.</li>
            <li>Leave a 10-30 second review to improve future ranking.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
