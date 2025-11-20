"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import RemindFlashcards from "./remind-flashcards";
import RemindDrawer from "./remind-drawer";

export default function RemindHeader() {
  const isMobile = useIsMobile();

  if (isMobile === undefined) {
    return null; // Wait for hydration
  }

  return isMobile ? <RemindDrawer /> : <RemindFlashcards />;
}

