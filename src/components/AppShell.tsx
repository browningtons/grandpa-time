import { Link, NavLink, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { queryClient } from "../lib/queryClient";
import { cn } from "../lib/utils";

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    queryClient.clear();
    navigate("/");
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/dashboard" className="text-lg font-bold text-brand-700">
            GrandpaTime
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-1.5",
                  isActive ? "bg-brand-100 text-brand-800" : "text-slate-600 hover:bg-slate-100"
                )
              }
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-1.5",
                  isActive ? "bg-brand-100 text-brand-800" : "text-slate-600 hover:bg-slate-100"
                )
              }
            >
              Settings
            </NavLink>
            <button type="button" onClick={handleSignOut} className="btn-secondary">
              Sign out
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
