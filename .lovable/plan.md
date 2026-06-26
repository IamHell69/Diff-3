## Goal
Skip the email-domain setup entirely. Instead of the app sending mail itself, route every feedback / contact action through the user's own email client via `mailto:` links pointed at **helliam74@gmail.com**. Analytics stays in the database (no sender domain exists, so it can't be emailed) and gets a simple in-app admin view.

## What changes

### 1. Feedback → `mailto:` (no backend send)
- `FeedbackButton.tsx` modal keeps the same fields (category, message, environment metadata).
- On submit it does two things:
  1. Still saves the row to the `feedback` table (so nothing is lost if the user cancels their mail client).
  2. Opens `mailto:helliam74@gmail.com` with:
     - **Subject:** `[Differential] {category} — {short summary}`
     - **Body:** the message + auto-captured env block (route, OS, browser, screen size, app version, user id/email if signed in).
- Help-menu items "Report a Bug", "Request a Feature", "Contact Us" all become pre-filled `mailto:` links to the same address with the right subject prefix.

### 2. Analytics → in-app admin page (no email)
- New route `/admin/feedback` (gated by the existing `admin` role via `has_role`).
- Two tabs:
  - **Feedback inbox** — list of `feedback` rows, newest first, with category filter and a "Reply" button that opens `mailto:` to the submitter.
  - **Analytics** — top events, page views, average session time, most-visited routes, drop-off pages, computed from `analytics_events`.
- Non-admins get a 404.

### 3. Cleanup
- Remove the earlier "set up email domain" prompt from the Help menu / settings.
- Add a tiny note in Settings → About: "Feedback opens your email app and is sent to helliam74@gmail.com."

## What this does NOT do
- No outbound email from the server, no domain, no Resend/Mailgun, no DNS.
- No daily digest email (impossible without a sender). The admin page replaces it.

## Trade-offs you should know
- `mailto:` only works if the user has a mail client configured (desktop Mail/Outlook, or Gmail set as default handler). On a fresh browser with no handler, the link does nothing — that's why we still write to the `feedback` table as the source of truth.
- You'll see submissions in **two** places: your inbox (when the user actually sends the email) and `/admin/feedback` (always).

Approve and I'll build it.