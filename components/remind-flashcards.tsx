"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { Bell, CheckCircle2, X } from "lucide-react";
import Link from "next/link";

interface RemindCard {
  id: string;
  card_id: string;
  next_review_date: string;
  cards: {
    id: string;
    front: string;
    back: string;
    topic_id: string;
    topics: {
      id: string;
      title: string;
      module_id: string;
      modules: {
        id: string;
        title: string;
      };
    };
  };
}

export default function RemindFlashcards() {
  const [remindCards, setRemindCards] = useState<RemindCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchRemindCards();
    // Refresh every minute
    const interval = setInterval(fetchRemindCards, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchRemindCards = async () => {
    // Mock data for now
    const mockData: RemindCard[] = [
      {
        id: "1",
        card_id: "card1",
        next_review_date: new Date().toISOString(),
        cards: {
          id: "card1",
          front: "What is React?",
          back: "A JavaScript library for building user interfaces",
          topic_id: "topic1",
          topics: {
            id: "topic1",
            title: "React Basics",
            module_id: "module1",
            modules: {
              id: "module1",
              title: "Web Development",
            },
          },
        },
      },
      {
        id: "2",
        card_id: "card2",
        next_review_date: new Date(Date.now() - 86400000).toISOString(), // Yesterday
        cards: {
          id: "card2",
          front: "What is TypeScript?",
          back: "A typed superset of JavaScript",
          topic_id: "topic2",
          topics: {
            id: "topic2",
            title: "TypeScript Fundamentals",
            module_id: "module1",
            modules: {
              id: "module1",
              title: "Web Development",
            },
          },
        },
      },
      {
        id: "3",
        card_id: "card3",
        next_review_date: new Date().toISOString(),
        cards: {
          id: "card3",
          front: "What is Next.js?",
          back: "A React framework for production",
          topic_id: "topic1",
          topics: {
            id: "topic1",
            title: "React Basics",
            module_id: "module1",
            modules: {
              id: "module1",
              title: "Web Development",
            },
          },
        },
      },
      {
        id: "4",
        card_id: "card4",
        next_review_date: new Date(Date.now() - 2 * 86400000).toISOString(), // 2 days ago
        cards: {
          id: "card4",
          front: "What is CSS?",
          back: "Cascading Style Sheets for styling web pages",
          topic_id: "topic3",
          topics: {
            id: "topic3",
            title: "CSS Basics",
            module_id: "module1",
            modules: {
              id: "module1",
              title: "Web Development",
            },
          },
        },
      },
    ];

    setRemindCards(mockData);
    setLoading(false);

    // Uncomment below when ready to use real data
    /*
    const supabase = getSupabaseClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) return;

    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from("study_progress")
      .select(
        `
        id,
        card_id,
        next_review_date,
        cards!inner(
          id,
          front,
          back,
          topic_id,
          topics!inner(
            id,
            title,
            module_id,
            modules!inner(
              id,
              title
            )
          )
        )
      `
      )
      .eq("user_id", session.user.id)
      .lte("next_review_date", now)
      .order("next_review_date", { ascending: true });

    if (!error && data) {
      setRemindCards(data as RemindCard[]);
    }
    setLoading(false);
    */
  };

  const markAsRead = async (progressId: string) => {
    // Mock: Remove from list
    setRemindCards((prev) => prev.filter((card) => card.id !== progressId));

    // Uncomment below when ready to use real data
    /*
    const supabase = getSupabaseClient();
    // Update next_review_date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await supabase
      .from("study_progress")
      .update({ next_review_date: tomorrow.toISOString() })
      .eq("id", progressId);

    fetchRemindCards();
    */
  };

  const markAllAsRead = async () => {
    // Mock: Clear all
    setRemindCards([]);

    // Uncomment below when ready to use real data
    /*
    const supabase = getSupabaseClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) return;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await supabase
      .from("study_progress")
      .update({ next_review_date: tomorrow.toISOString() })
      .eq("user_id", session.user.id)
      .lte("next_review_date", new Date().toISOString());

    fetchRemindCards();
    */
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const cardDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffTime = cardDate.getTime() - today.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === -1) return "Yesterday";
    if (diffDays === 1) return "Tomorrow";
    
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${months[date.getMonth()]} ${date.getDate()}, ${hours}:${minutes}`;
  };

  const groupByDate = (cards: RemindCard[]) => {
    const groups: Record<string, RemindCard[]> = {};

    cards.forEach((card) => {
      const key = formatDate(card.next_review_date);

      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(card);
    });

    return groups;
  };

  const groupedCards = groupByDate(remindCards);
  const count = remindCards.length;

  if (loading) {
    return null;
  }

  if (count === 0) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex items-center gap-2 px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 transition-colors backdrop-blur-sm"
      >
        <Bell className="w-5 h-5" />
        <span className="hidden sm:inline">Remind</span>
        {count > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div
            className="absolute right-0 top-full mt-2 w-96 max-w-[calc(100vw-2rem)] max-h-[80vh] overflow-y-auto z-50 rounded-xl border border-white/20 backdrop-blur-sm"
            style={{
              background:
                "linear-gradient(135deg, rgba(147, 197, 253, 0.2) 0%, rgba(196, 181, 253, 0.2) 100%)",
              boxShadow:
                "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
            }}
          >
            <div className="p-4 border-b border-white/20 flex items-center justify-between sticky top-0 bg-inherit backdrop-blur-sm">
              <h3 className="font-semibold text-lg">Remind Flashcards</h3>
              <div className="flex items-center gap-2">
                {count > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs px-2 py-1 rounded border border-white/20 hover:bg-white/10 transition-colors"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-white/10 rounded transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 space-y-6">
              {Object.entries(groupedCards).map(([dateKey, cards]) => (
                <div key={dateKey}>
                  <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
                    {dateKey}
                  </h4>
                  <div className="space-y-2">
                    {cards.map((remindCard) => (
                      <div
                        key={remindCard.id}
                        className="p-3 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <Link
                              href={`/topic/${remindCard.cards.topic_id}`}
                              className="block"
                              onClick={() => setIsOpen(false)}
                            >
                              <p className="text-sm font-medium line-clamp-2 mb-1">
                                {remindCard.cards.front}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {remindCard.cards.topics.modules.title} /{" "}
                                {remindCard.cards.topics.title}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                Due: {formatDateTime(remindCard.next_review_date)}
                              </p>
                            </Link>
                          </div>
                          <button
                            onClick={() => markAsRead(remindCard.id)}
                            className="p-1.5 hover:bg-white/20 rounded transition-colors flex-shrink-0"
                            title="Mark as read"
                          >
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

