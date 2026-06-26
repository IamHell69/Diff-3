// Bookmark toggle shown on the debrief.
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { isBookmarked, toggleBookmark } from "@/lib/learning.functions";
import type { ModeKey } from "@/lib/cases";

interface Props {
  mode: ModeKey;
  caseSlug: string;
}

export function BookmarkButton({ mode, caseSlug }: Props) {
  const check = useServerFn(isBookmarked);
  const toggle = useServerFn(toggleBookmark);
  const [bookmarked, setBookmarked] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let alive = true;
    check({ data: { mode, case_slug: caseSlug } })
      .then((r) => alive && setBookmarked(r.bookmarked))
      .catch(() => alive && setBookmarked(false));
    return () => {
      alive = false;
    };
  }, [check, mode, caseSlug]);

  async function onClick() {
    if (pending) return;
    setPending(true);
    try {
      const r = await toggle({ data: { mode, case_slug: caseSlug } });
      setBookmarked(r.bookmarked);
      toast.success(r.bookmarked ? "Case bookmarked" : "Bookmark removed");
    } catch (e) {
      toast.error("Couldn't update bookmark");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button size="lg" variant="outline" onClick={onClick} disabled={pending || bookmarked === null}>
      {bookmarked ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}
      {bookmarked ? "Bookmarked" : "Bookmark case"}
    </Button>
  );
}
