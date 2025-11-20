"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";
import Link from "next/link";
import { Menu, X, Bell, User, LogOut } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

interface NavMenuDrawerProps {
  remindCount?: number;
}

export default function NavMenuDrawer({ remindCount = 0 }: NavMenuDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    setIsOpen(false);
  };

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen} direction="left">
      <DrawerTrigger asChild>
        <button className="p-2 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm">
          <Menu className="w-5 h-5" />
        </button>
      </DrawerTrigger>
      <DrawerContent
        direction="left"
        className="h-full max-h-screen w-3/4 sm:max-w-sm"
        style={{
          background: "hsl(220 20% 10%)",
        }}
      >
        <DrawerHeader className="border-b border-white/20">
          <div className="flex items-center justify-between">
            <DrawerTitle>Menu</DrawerTitle>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-white/10 rounded transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </DrawerHeader>
        <div className="p-4 space-y-2">
          <Link
            href="/remind"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 p-3 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm"
          >
            <div className="relative">
              <Bell className="w-5 h-5" />
              {remindCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {remindCount > 9 ? "9+" : remindCount}
                </span>
              )}
            </div>
            <span>Remind Flashcards</span>
          </Link>
          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 p-3 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm"
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-3 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm text-left"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

