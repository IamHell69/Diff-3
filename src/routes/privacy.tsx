import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Differential" },
      {
        name: "description",
        content:
          "How Differential collects, uses, and protects your information. Educational platform — not for real patient data.",
      },
      { property: "og:title", content: "Privacy Policy — Differential" },
      {
        property: "og:description",
        content: "What we collect, how we use it, and your rights.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-sky-400" />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-muted-foreground">
              Last updated: 26 June 2026
            </p>
          </div>
        </div>

        <div className="prose prose-invert mt-8 max-w-none text-sm leading-relaxed text-muted-foreground prose-headings:text-foreground prose-strong:text-foreground">
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-amber-200">
            <strong>Important:</strong> Differential is an educational simulator. It is{" "}
            <strong>not</strong> a clinical tool, does not provide medical advice, and must
            <strong> never</strong> be used to enter, store, or process real patient-identifiable
            information (PHI/PII) in cases, chats, or feedback.
          </p>

          <h2>1. Information we collect</h2>
          <ul>
            <li><strong>Account details:</strong> email, display name, year of study.</li>
            <li>
              <strong>Usage data:</strong> the cases you attempt, decisions you make in
              simulations, scores, and progress.
            </li>
            <li>
              <strong>Optional feedback:</strong> messages you submit via the Feedback widget,
              including browser, OS, screen size, page, and timestamp captured automatically.
            </li>
            <li>
              <strong>BYOK API keys:</strong> if you supply your own Google Gemini API key, it
              is stored only in your browser's local storage and forwarded per-request to
              Google. We do not persist it on our servers.
            </li>
          </ul>

          <h2>2. How we use it</h2>
          <ul>
            <li>To operate, secure, and improve the platform.</li>
            <li>To personalise your curriculum, tutor recommendations, and scoring.</li>
            <li>To respond to support requests and investigate bug reports.</li>
            <li>To monitor aggregate usage (which features are used most, where users get stuck).</li>
          </ul>

          <h2>3. Cookies & local storage</h2>
          <p>
            We use browser local storage for authentication sessions, your BYOK key, and
            onboarding flags. We do not use third-party advertising cookies.
          </p>

          <h2>4. Third-party services</h2>
          <ul>
            <li><strong>Authentication & database:</strong> Lovable Cloud (Supabase infrastructure).</li>
            <li><strong>Hosting:</strong> Cloudflare edge network.</li>
            <li>
              <strong>AI providers:</strong> Google Gemini (via your own API key) for AI
              Simulator, Tutor, and adaptive curriculum.
            </li>
          </ul>

          <h2>5. Data security</h2>
          <p>
            All traffic is encrypted in transit (TLS). Database access is gated by row-level
            security policies. You should still avoid entering any real patient data.
          </p>

          <h2>6. Your rights</h2>
          <p>
            You can view, correct, or delete your account data at any time from{" "}
            <Link to="/settings" className="text-sky-300 underline">Settings</Link>. Email us
            to request a full export or erasure.
          </p>

          <h2>7. Children's privacy</h2>
          <p>
            Differential is intended for users aged 16 and over. We do not knowingly collect
            information from children under 16.
          </p>

          <h2>8. Changes to this policy</h2>
          <p>
            We may update this policy. Material changes will be announced in-app or by email.
          </p>

          <h2>9. Contact</h2>
          <p>
            Questions? Use the in-app Feedback button or email{" "}
            <a href="mailto:helliam74@gmail.com" className="text-sky-300 underline">
              hello@differential.app
            </a>.
          </p>
        </div>
      </div>
    </div>
  );
}
