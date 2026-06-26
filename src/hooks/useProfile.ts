import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { GameMode, PlayerRank } from "@/lib/differential";

export interface Profile {
  id: string;
  display_name: string | null;
  email: string | null;
  rank: PlayerRank;
  xp: number;
  unlocked_modes: GameMode[];
  is_guest: boolean;
  created_at: string;
  year_of_study?: number | null;
  tutorial_seen_at?: string | null;
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async (): Promise<Profile | null> => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userData.user.id)
        .maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
  });
}
