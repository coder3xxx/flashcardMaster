"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";
import NavHeader from "@/components/nav-header";

interface RemindCard {
  id: string;
  card_id: string;
  next_review_date: string;
  cards: {
    id: string;
    front: string;
    back: string;
    front_image_url?: string;
    back_type: string;
    back_image_url?: string;
    back_audio_url?: string;
    back_video_url?: string;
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

export default function RemindPage() {
  const [remindCards, setRemindCards] = useState<RemindCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const router = useRouter();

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
          back_type: "text",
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
        next_review_date: new Date(Date.now() - 86400000).toISOString(),
        cards: {
          id: "card2",
          front: "What is TypeScript?",
          back: "A typed superset of JavaScript",
          back_type: "text",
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
          back_type: "text",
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
        next_review_date: new Date(Date.now() - 2 * 86400000).toISOString(),
        cards: {
          id: "card4",
          front: "What is CSS?",
          back: "Cascading Style Sheets for styling web pages",
          back_type: "text",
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
  };

  const markAsRead = async (progressId: string) => {
    // Mock: Remove from list
    setRemindCards((prev) => prev.filter((card) => card.id !== progressId));
  };

  const markAllAsRead = async () => {
    // Mock: Clear all
    setRemindCards([]);
  };

  useEffect(() => {
    const supabase = getSupabaseClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login");
        return;
      }
      fetchRemindCards();
    });
  }, [router]);

  const toggleFlip = (cardId: string) => {
    setFlipped((prev) => ({
      ...prev,
      [cardId]: !prev[cardId],
    }));
  };

  const formatDateFull = (dateString: string) => {
    const date = new Date(dateString);
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];

    return `${days[date.getDay()]}, ${
      months[date.getMonth()]
    } ${date.getDate()}, ${date.getFullYear()}`;
  };

  const groupByDate = (cards: RemindCard[]) => {
    const groups: Record<string, RemindCard[]> = {};

    cards.forEach((card) => {
      const date = new Date(card.next_review_date);
      const dateKey = `${date.getFullYear()}-${String(date.getMonth()).padStart(
        2,
        "0"
      )}-${String(date.getDate()).padStart(2, "0")}`;

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(card);
    });

    // Sort by date (most recent first)
    const sortedKeys = Object.keys(groups).sort((a, b) => {
      return new Date(b).getTime() - new Date(a).getTime();
    });

    return sortedKeys.map((key) => ({
      dateKey: key,
      date: groups[key][0].next_review_date,
      cards: groups[key],
    }));
  };

  const groupedCards = groupByDate(remindCards);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#1a1a2e] to-background">
      <NavHeader />

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">
              Remind Flashcards
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Review flashcards that are due for study
            </p>
          </div>
          {remindCards.length > 0 && (
            <button
              onClick={markAllAsRead}
              className="w-full sm:w-auto px-6 py-2 bg-accent text-accent-foreground rounded-lg font-semibold hover:bg-accent/90 transition-colors"
            >
              Mark All Read
            </button>
          )}
        </div>

        {remindCards.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground mb-4">
              No flashcards to remind. Great job!
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {groupedCards.map((group) => {
              const dateInfo = formatDateFull(group.date);
              return (
                <div key={group.dateKey} className="space-y-4">
                  {/* Date Header */}
                  <div className="flex items-center gap-3 sm:gap-4">
                    <p className="text-xs sm:text-sm text-muted-foreground/70 whitespace-nowrap">
                      {dateInfo}
                    </p>
                    <div className="flex-1 h-px bg-border/30"></div>
                  </div>

                  {/* Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {group.cards.map((remindCard) => (
                      <RemindCard
                        key={remindCard.id}
                        remindCard={remindCard}
                        flipped={flipped[remindCard.id]}
                        onFlip={() => toggleFlip(remindCard.id)}
                        onMarkRead={() => markAsRead(remindCard.id)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function RemindCard({
  remindCard,
  flipped,
  onFlip,
  onMarkRead,
}: {
  remindCard: RemindCard;
  flipped: boolean;
  onFlip: () => void;
  onMarkRead: () => void;
}) {
  const card = remindCard.cards;

  return (
    <div
      style={{
        background:
          "linear-gradient(135deg, rgba(147, 197, 253, 0.15) 0%, rgba(196, 181, 253, 0.15) 100%)",
        boxShadow:
          "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
      }}
      className="border border-white/20 rounded-xl overflow-hidden hover:border-primary/50 transition-all group relative backdrop-blur-sm"
    >
      {/* Flip Card */}
      <div
        onClick={onFlip}
        className="h-40 cursor-pointer"
        style={{ perspective: "1000px" }}
      >
        <div
          className="relative w-full h-full"
          style={{
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            transformStyle: "preserve-3d",
            transition: "transform 0.6s",
          }}
        >
          {/* Front Side */}
          <div
            className="absolute inset-0 w-full h-full p-4 flex flex-col items-center justify-center text-center hover:opacity-90 transition-all rounded-t-xl"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background:
                "linear-gradient(135deg, rgba(147, 197, 253, 0.25) 0%, rgba(196, 181, 253, 0.25) 100%)",
            }}
          >
            <div className="space-y-2">
              {card.front_image_url && (
                <img
                  src={card.front_image_url || "/placeholder.svg"}
                  alt="Front"
                  className="w-full h-16 object-cover rounded-lg"
                />
              )}
              <div>
                <p className="text-xs text-muted-foreground mb-1">Question</p>
                <p className="text-sm font-semibold line-clamp-3">
                  {card.front}
                </p>
              </div>
              <p className="text-xs text-muted-foreground">Click to reveal</p>
            </div>
          </div>

          {/* Back Side */}
          <div
            className="absolute inset-0 w-full h-full p-4 flex flex-col items-center justify-center text-center hover:opacity-90 transition-all rounded-t-xl"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              background:
                "linear-gradient(135deg, rgba(196, 181, 253, 0.25) 0%, rgba(251, 207, 232, 0.25) 100%)",
            }}
          >
            <div className="space-y-2 w-full">
              {card.back_type === "image" && card.back_image_url && (
                <img
                  src={card.back_image_url || "/placeholder.svg"}
                  alt="Answer"
                  className="w-full h-16 object-cover rounded-lg"
                />
              )}
              {card.back_type === "audio" && card.back_audio_url && (
                <audio src={card.back_audio_url} controls className="w-full" />
              )}
              {card.back_type === "video" && card.back_video_url && (
                <video
                  src={card.back_video_url}
                  controls
                  className="w-full h-16 rounded-lg"
                />
              )}
              <div>
                <p className="text-xs text-muted-foreground mb-1">Answer</p>
                <p className="text-sm line-clamp-3">{card.back}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onMarkRead();
        }}
        className="px-6 py-2 text-muted-foreground hover:text-green-400 transition-colors text-sm w-full border-t border-white/10 hover:bg-green-500/10 backdrop-blur-sm bg-white/5"
      >
        Mark as Read
      </button>
    </div>
  );
}
