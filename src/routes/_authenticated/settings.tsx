import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ExternalLink, KeyRound, LogOut, Save, ShieldAlert, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { updateDisplayName, wipeMyProgress } from "@/lib/dev.functions";
import { getUserGeminiKey, setUserGeminiKey, looksLikeGeminiKey } from "@/lib/user-gemini";
import { notifyAiKeyChanged } from "@/lib/ai-availability";


export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Differential" },
      { name: "description", content: "Game and account settings." },
    ],
  }),
  component: SettingsPage,
});

const PREFS_KEY = "differential.prefs.v1";

interface Prefs {
  reducedMotion: boolean;
  sfx: boolean;
  showVitalsAlways: boolean;
}

function loadPrefs(): Prefs {
  if (typeof window === "undefined")
    return { reducedMotion: false, sfx: true, showVitalsAlways: false };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { reducedMotion: false, sfx: true, showVitalsAlways: false };
}

function SettingsPage() {
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs());
  const [geminiKey, setGeminiKey] = useState<string>(() => getUserGeminiKey() ?? "");
  const [showKey, setShowKey] = useState(false);
  const hasSavedKey = (getUserGeminiKey() ?? "") !== "";

  // Initialize name once profile loads
  if (profile && name === "" && profile.display_name) {
    setName(profile.display_name);
  }

  const updateName = useServerFn(updateDisplayName);
  const wipeFn = useServerFn(wipeMyProgress);

  const save = useMutation({
    mutationFn: () => updateName({ data: { name } }),
    onSuccess: () => {
      toast.success("Display name updated.");
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(String((e as Error).message)),
  });

  const wipe = useMutation({
    mutationFn: () => wipeFn(),
    onSuccess: () => {
      toast.success("Progress wiped. Starting fresh.");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(String((e as Error).message)),
  });

  const updatePref = (k: keyof Prefs, v: boolean) => {
    const next = { ...prefs, [k]: v };
    setPrefs(next);
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {}
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Couldn't sign you out", { description: error.message });
      return;
    }
    navigate({ to: "/" });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to hospital
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>How you appear on rounds and on shift reports.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="display-name">Display name</Label>
            <div className="flex gap-2">
              <Input
                id="display-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Smith"
                maxLength={40}
              />
              <Button onClick={() => save.mutate()} disabled={save.isPending || !name.trim()}>
                <Save className="h-4 w-4" />
                Save
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">2–40 characters.</p>
          </div>

          <div className="space-y-1 border-t border-border pt-4">
            <div className="text-sm font-medium">Email</div>
            <div className="text-sm text-muted-foreground">
              {profile?.email ?? (profile?.is_guest ? "Guest registry — no email on file" : "—")}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <Button variant="outline" onClick={signOut}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gameplay preferences</CardTitle>
          <CardDescription>
            Stored on this device. They take effect immediately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <PrefRow
            label="Reduced motion"
            description="Disable ticking animations and pulse effects on monitors."
            checked={prefs.reducedMotion}
            onChange={(v) => updatePref("reducedMotion", v)}
          />
          <PrefRow
            label="Sound effects"
            description="Monitor beeps, alert tones, and code blue alarms."
            checked={prefs.sfx}
            onChange={(v) => updatePref("sfx", v)}
          />
          <PrefRow
            label="Always show vitals"
            description="Skip the 'Take vitals' step and reveal observations immediately."
            checked={prefs.showVitalsAlways}
            onChange={(v) => updatePref("showVitalsAlways", v)}
          />
        </CardContent>
      </Card>

      <Card id="ai-provider" className="border-sky-500/30 scroll-mt-24">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-500" />
            AI provider — bring your own Gemini key (required)
          </CardTitle>
          <CardDescription>
            Differential's AI features — patient interviews, consultant debriefs, teaching
            cards, and end-of-shift reports — run entirely on <em>your</em> personal Google
            Gemini API key. The free tier covers most play sessions and nothing is billed to
            Differential. Without a key, AI features stay locked but the rest of the
            simulator (exam, investigations, differential board, telemetry) works normally.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="gemini-key" className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              Gemini API key
            </Label>
            <div className="flex gap-2">
              <Input
                id="gemini-key"
                type={showKey ? "text" : "password"}
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIza..."
                autoComplete="off"
                spellCheck={false}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowKey((s) => !s)}
                title={showKey ? "Hide" : "Show"}
              >
                {showKey ? "Hide" : "Show"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Stored only in this browser (localStorage). Never sent to anyone except Google's
              Gemini API. Clearing your browser data removes it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => {
                const k = geminiKey.trim();
                if (!k) {
                  setUserGeminiKey(null);
                  notifyAiKeyChanged();
                  toast.success("Key removed. AI features are now locked.");
                  return;
                }
                if (!looksLikeGeminiKey(k)) {
                  toast.error("That key looks too short — paste the full Gemini API key from AI Studio.");
                  return;
                }
                setUserGeminiKey(k);
                notifyAiKeyChanged();
                toast.success("AI features unlocked. Welcome to the hospital.");
              }}
            >
              <Save className="h-4 w-4" />
              Save key
            </Button>
            {hasSavedKey && (
              <Button
                variant="outline"
                onClick={() => {
                  setUserGeminiKey(null);
                  setGeminiKey("");
                  notifyAiKeyChanged();
                  toast.success("Removed. AI features are now locked.");
                }}
              >
                <Trash2 className="h-4 w-4" />
                Remove key
              </Button>
            )}
            <Button asChild variant="ghost" size="sm" className="ml-auto">
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer noopener"
              >
                Get a free key
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>

          <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
            <strong>Status:</strong>{" "}
            {hasSavedKey ? (
              <span className="text-sky-600 dark:text-sky-400">
                ✓ AI enabled — using your Gemini account
              </span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400">
                ✗ AI locked — no key on file
              </span>
            )}
            <div className="mt-1 text-muted-foreground">
              Heads up: Google Sign-in (used to log into Differential) cannot grant access to
              your Gemini billing. Google requires an explicit API key generated in AI Studio —
              there's no permission prompt we can hook into during login.
            </div>
          </div>
        </CardContent>
      </Card>




      <Card className="border-rose-500/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-600">
            <ShieldAlert className="h-4 w-4" />
            Danger zone
          </CardTitle>
          <CardDescription>
            Reset your hospital career back to medical student with zero XP and no case history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="h-4 w-4" />
                Wipe my progress
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Wipe all clinical progress?</AlertDialogTitle>
                <AlertDialogDescription>
                  This deletes every case attempt, every competency, and resets your rank and XP.
                  Your account stays. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => wipe.mutate()}>Wipe</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}

function PrefRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
