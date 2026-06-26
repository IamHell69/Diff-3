export const FEEDBACK_EMAIL = "helliam74@gmail.com";

export function buildFeedbackMailto(opts: {
  category: string;
  message: string;
  email?: string;
  page_path?: string;
  os?: string;
  screen_size?: string;
  app_version?: string;
  user_agent?: string;
}): string {
  const subject = `[Differential] ${opts.category} — ${opts.message.slice(0, 60).replace(/\s+/g, " ")}`;
  const body = [
    opts.message,
    "",
    "—",
    `Category: ${opts.category}`,
    opts.email ? `Reply-to: ${opts.email}` : null,
    opts.page_path ? `Page: ${opts.page_path}` : null,
    opts.os ? `OS: ${opts.os}` : null,
    opts.screen_size ? `Screen: ${opts.screen_size}` : null,
    opts.app_version ? `App: ${opts.app_version}` : null,
    opts.user_agent ? `UA: ${opts.user_agent}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
