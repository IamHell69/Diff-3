import { createFileRoute, Link } from "@tanstack/react-router";
import { ScrollText, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Differential" },
      {
        name: "description",
        content:
          "The rules for using Differential — an educational clinical reasoning simulator. Not medical advice.",
      },
      { property: "og:title", content: "Terms of Service — Differential" },
      {
        property: "og:description",
        content: "Educational use only. No real patient data. Be a good citizen.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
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
          <ScrollText className="h-7 w-7 text-sky-400" />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Terms of Service</h1>
            <p className="text-xs text-muted-foreground">Last updated: 26 June 2026</p>
          </div>
        </div>

        <div className="prose prose-invert mt-8 max-w-none text-sm leading-relaxed text-muted-foreground prose-headings:text-foreground prose-strong:text-foreground">
          <p className="rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-rose-200">
            <strong>Educational use only.</strong> Differential is a clinical-reasoning
            simulator. It does <strong>not</strong> provide medical advice and must never be
            used for the care of real patients.
          </p>

          <h2>1. Acceptance</h2>
          <p>By creating an account or using Differential you agree to these Terms.</p>

          <h2>2. Educational purpose</h2>
          <p>
            All cases, AI patients, and feedback are synthetic and provided for learning.
            Nothing on the platform constitutes professional medical, legal, or financial
            advice.
          </p>

          <h2>3. No medical advice</h2>
          <p>
            Do not rely on Differential for real clinical decision-making. Always defer to
            qualified professionals and validated guidelines.
          </p>

          <h2>4. Accounts</h2>
          <p>
            You are responsible for your account credentials and for activity that occurs
            under your account. Provide accurate information when you sign up.
          </p>

          <h2>5. Acceptable use</h2>
          <p>You agree not to:</p>
          <ul>
            <li>Abuse, harass, or harm other users or AI patients in chats.</li>
            <li>Scrape, reverse engineer, or attempt to extract source data.</li>
            <li>Use the platform for any illegal purpose or to attack our infrastructure.</li>
            <li>
              <strong>Enter or upload real patient-identifiable information (PHI/PII)</strong>{" "}
              in cases, chats, or feedback. You are solely responsible for ensuring no
              confidential patient data is submitted.
            </li>
          </ul>

          <h2>6. AI conduct & moderation</h2>
          <p>
            We use automated and manual moderation. Repeated or severe violations may result
            in temporary suspension or permanent ban without refund.
          </p>

          <h2>7. Intellectual property</h2>
          <p>
            Differential, including all case content, illustrations, code, and brand
            materials, is owned by us or our licensors and protected by intellectual property
            law. Your generated session data belongs to you.
          </p>

          <h2>8. Premium subscriptions</h2>
          <p>
            When paid plans are introduced, billing terms, cancellation, and refund policies
            will be presented at checkout and become part of these Terms.
          </p>

          <h2>9. Disclaimer of warranties</h2>
          <p>
            The platform is provided "as is" and "as available", without warranties of any
            kind. We do not guarantee uninterrupted or error-free operation.
          </p>

          <h2>10. Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, Differential and its operators are not
            liable for indirect, incidental, or consequential damages arising from your use of
            the platform.
          </p>

          <h2>11. Termination</h2>
          <p>
            We may suspend or terminate accounts that breach these Terms. You may delete your
            account at any time from Settings.
          </p>

          <h2>12. Governing law</h2>
          <p>
            These Terms are governed by the laws of the jurisdiction in which Differential is
            operated. This will be updated when the business is formally incorporated.
          </p>

          <h2>13. Contact</h2>
          <p>
            Questions? Email{" "}
            <a href="mailto:helliam74@gmail.com" className="text-sky-300 underline">
              hello@differential.app
            </a>{" "}
            or use the in-app Feedback button.
          </p>
        </div>
      </div>
    </div>
  );
}
