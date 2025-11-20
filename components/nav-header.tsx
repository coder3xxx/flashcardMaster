"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";
import { Bell, User, LogOut, ArrowLeft } from "lucide-react";
import NavMenuDrawer from "./nav-menu-drawer";
import { useState, useEffect } from "react";

interface NavHeaderProps {
  showBack?: boolean;
  backHref?: string;
  backLabel?: string;
}

export default function NavHeader({
  showBack = false,
  backHref = "/dashboard",
  backLabel = "Back",
}: NavHeaderProps) {
  const isMobile = useIsMobile();
  const router = useRouter();
  const [remindCount, setRemindCount] = useState(0);

  useEffect(() => {
    // Mock remind count
    setRemindCount(4);
  }, []);

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  if (isMobile === undefined) {
    return null; // Wait for hydration
  }

  return (
    <nav className="border-b border-border/30 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link
          href="/dashboard"
          className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
        >
          Flashcard Master
        </Link>
        <div className="flex gap-3 items-center">
          {isMobile ? (
            <>
              {showBack && (
                <Link
                  href={backHref}
                  className="px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm text-sm"
                >
                  {backLabel}
                </Link>
              )}
              <NavMenuDrawer remindCount={remindCount} />
            </>
          ) : (
            <>
              {showBack && (
                <Link
                  href={backHref}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{backLabel}</span>
                </Link>
              )}
              <Link
                href="/remind"
                className="relative flex items-center gap-2 px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm"
              >
                <Bell className="w-5 h-5" />
                <span>Remind</span>
                {remindCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {remindCount > 9 ? "9+" : remindCount}
                  </span>
                )}
              </Link>
              <Link
                href="/profile"
                className="px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm"
              >
                Profile
              </Link>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

