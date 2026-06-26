import { useMemo } from "react";
import { createAvatar } from "@dicebear/core";
import * as avataaars from "@dicebear/avataaars";
import { cn } from "@/lib/utils";

interface PatientPortraitProps {
  seed: string;
  sex?: "M" | "F" | "X";
  className?: string;
  size?: number;
}

export function PatientPortrait({ seed, className, size = 96 }: PatientPortraitProps) {
  const svg = useMemo(() => {
    return createAvatar(avataaars, {
      seed,
      size,
      radius: 16,
      backgroundColor: ["b6e3f4", "c0aede", "d1d4f9", "ffd5dc", "ffdfbf"],
    }).toString();
  }, [seed, size]);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-muted",
        className,
      )}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
      aria-label="Patient portrait"
      role="img"
    />
  );
}
