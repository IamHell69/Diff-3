import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Activity, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Differential" },
      { name: "description", content: "Sign in or continue as a guest to start your shift." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  // If already signed in, kick to dashboard.
  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted && data.user) navigate({ to: "/dashboard" });
    });
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const signInWithGoogle = async () => {
    setLoading("google");
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Google sign-in failed", { description: String(result.error.message ?? result.error) });
      setLoading(null);
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard" });
  };

  const signInAsGuest = async () => {
    setLoading("guest");
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      toast.error("Couldn't start guest shift", { description: error.message });
      setLoading(null);
      return;
    }
    toast.success("Welcome, doctor.");
    navigate({ to: "/dashboard" });
  };

  const emailAuth = async (mode: "signin" | "signup", formData: FormData) => {
    setLoading(mode);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const { error } =
      mode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin },
          });
    if (error) {
      toast.error(mode === "signin" ? "Sign in failed" : "Sign up failed", {
        description: error.message,
      });
      setLoading(null);
      return;
    }
    toast.success(mode === "signin" ? "Welcome back." : "Account created.");
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-md flex-col px-4 py-10">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Sign in to your shift</h1>
            <p className="text-xs text-muted-foreground">
              Your progress, patients saved, and rank are tied to your account.
            </p>
          </div>
        </div>

        <div className="mb-5 rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 text-xs leading-relaxed text-muted-foreground">
          <strong className="text-sky-400">Before you start:</strong> Differential's AI features
          (patient interviews, consultant debriefs, teaching cards) need a free Google Gemini
          API key — you'll paste it once in Settings after signing in. Google Sign-in does{" "}
          <em>not</em> grant Gemini access; Google requires an explicit key from{" "}
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer noopener"
            className="underline hover:text-sky-400"
          >
            AI Studio
          </a>
          . The rest of the simulator works without one.
        </div>



        <Button
          onClick={signInWithGoogle}
          disabled={loading !== null}
          variant="outline"
          className="w-full"
        >
          {loading === "google" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          Continue with Google
        </Button>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          or
          <div className="h-px flex-1 bg-border" />
        </div>

        <Tabs defaultValue="signin">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Create account</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form
              className="space-y-3 pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                emailAuth("signin", new FormData(e.currentTarget));
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="signin-email">Email</Label>
                <Input id="signin-email" name="email" type="email" required autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signin-password">Password</Label>
                <Input
                  id="signin-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading !== null}>
                {loading === "signin" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Sign in
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form
              className="space-y-3 pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                emailAuth("signup", new FormData(e.currentTarget));
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email</Label>
                <Input id="signup-email" name="email" type="email" required autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <p className="text-[11px] text-muted-foreground">At least 8 characters.</p>
              </div>
              <Button type="submit" className="w-full" disabled={loading !== null}>
                {loading === "signup" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Create account
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          or
          <div className="h-px flex-1 bg-border" />
        </div>

        <Button
          variant="ghost"
          className="w-full"
          onClick={signInAsGuest}
          disabled={loading !== null}
        >
          {loading === "guest" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Continue as guest
        </Button>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Guest progress is saved to this device only.
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.4-1.6 4-5.5 4-3.3 0-6-2.7-6-6.1S8.7 5.9 12 5.9c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.2 0-.6 0-1-.1-1.6H12z"
      />
    </svg>
  );
}
