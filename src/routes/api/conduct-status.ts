// Public client probe — returns the caller's current conduct status by userId.
// Used by the client hook to hide AI surfaces and show the banned screen.
import { createFileRoute } from "@tanstack/react-router";
import { getConductStatus } from "@/lib/moderation.server";

export const Route = createFileRoute("/api/conduct-status")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { userId } = (await request.json()) as { userId?: string };
        if (!userId) return new Response("userId required", { status: 400 });
        const status = await getConductStatus(userId);
        return Response.json(status);
      },
    },
  },
});
