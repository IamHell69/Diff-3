import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { HospitalHeader } from "@/components/differential/HospitalHeader";
import { OnboardingTour } from "@/components/onboarding/OnboardingTour";
import { FeedbackButton } from "@/components/feedback/FeedbackButton";
import { PageViewTracker } from "@/components/analytics/PageViewTracker";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <div className="min-h-screen bg-background">
      <HospitalHeader />
      <Outlet />
      <OnboardingTour />
      <FeedbackButton variant="floating" />
      <PageViewTracker />
    </div>
  );
}
