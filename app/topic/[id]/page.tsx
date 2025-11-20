"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";
import Link from "next/link";
import CreateFlashcardModal from "@/components/create-flashcard-modal";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

export default function TopicPage() {
  const [topic, setTopic] = useState<any>(null);
  const [cards, setCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const router = useRouter();
  const params = useParams();
  const topicId = params.id as string;

  useEffect(() => {
    const supabase = getSupabaseClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login");
        return;
      }
      fetchTopic();
      fetchCards();
    });
  }, [topicId, router]);

  const fetchTopic = async () => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("topics")
      .select("*")
      .eq("id", topicId)
      .single();

    if (!error && data) {
      setTopic(data);
    }
  };

  const fetchCards = async () => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("cards")
      .select("*")
      .eq("topic_id", topicId)
      .order("order_index", { ascending: true });

    if (!error && data) {
      setCards(data);
    }
    setLoading(false);
  };

  const handleDeleteCard = async (cardId: string) => {
    const supabase = getSupabaseClient();
    await supabase.from("cards").delete().eq("id", cardId);
    fetchCards();
  };

  const toggleFlip = (cardId: string) => {
    setFlipped((prev) => ({
      ...prev,
      [cardId]: !prev[cardId],
    }));
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = cards.findIndex((card) => card.id === active.id);
      const newIndex = cards.findIndex((card) => card.id === over.id);

      const newCards = arrayMove(cards, oldIndex, newIndex);
      setCards(newCards);

      // Update order_index in database
      const supabase = getSupabaseClient();
      const updates = newCards.map((card, index) => ({
        id: card.id,
        order_index: index,
      }));

      // Batch update all cards
      for (const update of updates) {
        await supabase
          .from("cards")
          .update({ order_index: update.order_index })
          .eq("id", update.id);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#1a1a2e] to-background">
      {/* Navigation */}
      <nav className="border-b border-border/30 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
          >
            Flashcard Master
          </Link>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-lg border border-border hover:bg-card transition-colors"
          >
            Back
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">{topic?.title}</h1>
            {topic?.image_url && (
              <img
                src={topic.image_url || "/placeholder.svg"}
                alt={topic.title}
                className="w-full max-w-md h-32 object-cover rounded-lg mb-4"
              />
            )}
            <p className="text-muted-foreground">{topic?.description}</p>
          </div>
          <button
            onClick={() => setShowCreateCard(true)}
            className="px-6 py-2 bg-accent text-accent-foreground rounded-lg font-semibold hover:bg-accent/90 transition-colors"
          >
            + New Card
          </button>
        </div>

        {cards.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground mb-4">
              No flashcards yet. Create your first one!
            </p>
            <button
              onClick={() => setShowCreateCard(true)}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              Create Card
            </button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={cards.map((card) => card.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cards.map((card) => (
                  <SortableCard
                    key={card.id}
                    card={card}
                    flipped={flipped[card.id]}
                    onFlip={() => toggleFlip(card.id)}
                    onDelete={() => handleDeleteCard(card.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </main>

      <CreateFlashcardModal
        topicId={topicId}
        isOpen={showCreateCard}
        onClose={() => setShowCreateCard(false)}
        onCreated={fetchCards}
      />
    </div>
  );
}

function SortableCard({
  card,
  flipped,
  onFlip,
  onDelete,
}: {
  card: any;
  flipped: boolean;
  onFlip: () => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="space-y-4 relative">
      <button
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 z-10 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors bg-card/80 backdrop-blur-sm rounded p-1"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="w-4 h-4" />
      </button>
      {/* Flip Card */}
      <div
        onClick={onFlip}
        className="h-56 cursor-pointer"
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
            className="absolute inset-0 w-full h-full bg-card border border-border/30 rounded-xl p-5 flex flex-col items-center justify-center text-center glow-effect hover:border-primary/50"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
          >
            <div className="space-y-3">
              {card.front_image_url && (
                <img
                  src={card.front_image_url || "/placeholder.svg"}
                  alt="Front"
                  className="w-full h-20 object-cover rounded-lg"
                />
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-2">Question</p>
                <p className="text-base font-semibold">{card.front}</p>
              </div>
              <p className="text-xs text-muted-foreground">
                Click to reveal answer
              </p>
            </div>
          </div>

          {/* Back Side - rotated 180deg initially, so when card flips it shows correctly */}
          <div
            className="absolute inset-0 w-full h-full bg-card border border-border/30 rounded-xl p-5 flex flex-col items-center justify-center text-center glow-effect hover:border-primary/50"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <div className="space-y-3 w-full">
              {card.back_type === "image" && card.back_image_url && (
                <img
                  src={card.back_image_url || "/placeholder.svg"}
                  alt="Answer"
                  className="w-full h-20 object-cover rounded-lg"
                />
              )}
              {card.back_type === "audio" && card.back_audio_url && (
                <audio src={card.back_audio_url} controls className="w-full" />
              )}
              {card.back_type === "video" && card.back_video_url && (
                <video
                  src={card.back_video_url}
                  controls
                  className="w-full h-20 rounded-lg"
                />
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-2">Answer</p>
                <p className="text-sm">{card.back}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Button */}
      <button
        onClick={onDelete}
        className="w-full px-4 py-2 text-muted-foreground hover:text-destructive transition-colors text-sm border border-border/30 rounded-lg hover:bg-destructive/10"
      >
        Delete Card
      </button>
    </div>
  );
}
