import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Settings, User, HelpCircle, Bug, Sparkles, Mail, ShieldCheck, ScrollText, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import logoAsset from "@/assets/differential-logo.png.asset.json";

export function HospitalHeader() {
  const navigate = useNavigate();

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Couldn't sign you out", { description: error.message });
      return;
    }
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <img
            src={logoAsset.url}
            alt="Differential logo"
            className="h-9 w-9 rounded-md object-contain"
          />
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">Differential</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Teaching Hospital
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1">
          <Button asChild variant="ghost" size="sm">
            <Link to="/profile">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/settings">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <HelpCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Help</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Help</DropdownMenuLabel>
              <DropdownMenuItem
                onSelect={() =>
                  window.dispatchEvent(
                    new CustomEvent("differential:open-feedback", { detail: { category: "bug" } }),
                  )
                }
              >
                <Bug className="h-4 w-4" /> Report a bug
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() =>
                  window.dispatchEvent(
                    new CustomEvent("differential:open-feedback", { detail: { category: "feature" } }),
                  )
                }
              >
                <Sparkles className="h-4 w-4" /> Request a feature
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href="mailto:helliam74@gmail.com?subject=%5BDifferential%5D%20Contact">
                  <Mail className="h-4 w-4" /> Contact us
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/about">
                  <Heart className="h-4 w-4" /> About
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/privacy">
                  <ShieldCheck className="h-4 w-4" /> Privacy Policy
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/terms">
                  <ScrollText className="h-4 w-4" /> Terms of Service
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </nav>
      </div>
    </header>
  );
}
