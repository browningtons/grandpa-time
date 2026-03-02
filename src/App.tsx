import { Navigate, Route, Routes } from "react-router-dom";
import { LandingPage } from "./pages/LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ActivityDetailPage } from "./pages/ActivityDetailPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { AppShell } from "./components/AppShell";
import { useAuthSession } from "./hooks/useAuthSession";
import { useProfile } from "./hooks/useProfile";

function LoadingState() {
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4">
      <p className="text-slate-600">Loading GrandpaTime...</p>
    </div>
  );
}

function RequireAuth({
  authed,
  children,
}: {
  authed: boolean;
  children: JSX.Element;
}) {
  if (!authed) {
    return <Navigate to="/auth" replace />;
  }
  return children;
}

function RequireOnboarding({
  onboardingComplete,
  children,
}: {
  onboardingComplete: boolean;
  children: JSX.Element;
}) {
  if (!onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

export function App() {
  const { session, loading } = useAuthSession();
  const profileQuery = useProfile(session?.user.id);

  if (loading || (session && profileQuery.isLoading)) {
    return <LoadingState />;
  }

  const onboardingComplete = Boolean(profileQuery.data?.onboarding_complete);

  return (
    <Routes>
      <Route
        path="/"
        element={
          session ? (
            <Navigate to={onboardingComplete ? "/dashboard" : "/onboarding"} replace />
          ) : (
            <LandingPage />
          )
        }
      />
      <Route
        path="/auth"
        element={session ? <Navigate to="/dashboard" replace /> : <AuthPage />}
      />
      <Route
        path="/onboarding"
        element={
          <RequireAuth authed={Boolean(session)}>
            <AppShell>
              <OnboardingPage />
            </AppShell>
          </RequireAuth>
        }
      />
      <Route
        path="/dashboard"
        element={
          <RequireAuth authed={Boolean(session)}>
            <RequireOnboarding onboardingComplete={onboardingComplete}>
              <AppShell>
                <DashboardPage />
              </AppShell>
            </RequireOnboarding>
          </RequireAuth>
        }
      />
      <Route
        path="/activity/:deckItemId"
        element={
          <RequireAuth authed={Boolean(session)}>
            <RequireOnboarding onboardingComplete={onboardingComplete}>
              <AppShell>
                <ActivityDetailPage />
              </AppShell>
            </RequireOnboarding>
          </RequireAuth>
        }
      />
      <Route
        path="/review/:deckItemId"
        element={
          <RequireAuth authed={Boolean(session)}>
            <RequireOnboarding onboardingComplete={onboardingComplete}>
              <AppShell>
                <ReviewPage />
              </AppShell>
            </RequireOnboarding>
          </RequireAuth>
        }
      />
      <Route
        path="/settings"
        element={
          <RequireAuth authed={Boolean(session)}>
            <RequireOnboarding onboardingComplete={onboardingComplete}>
              <AppShell>
                <SettingsPage />
              </AppShell>
            </RequireOnboarding>
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
