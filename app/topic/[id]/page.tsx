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
import NavHeader from "@/components/nav-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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
      <NavHeader showBack backHref="/dashboard" backLabel="Back" />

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
              <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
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
    transition: isDragging ? "none" : transition,
    opacity: 1,
    zIndex: isDragging ? 9999 : "auto",
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        background:
          "linear-gradient(135deg, rgba(147, 197, 253, 0.15) 0%, rgba(196, 181, 253, 0.15) 100%)",
        boxShadow:
          "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
      }}
      className="border border-white/20 rounded-xl overflow-hidden hover:border-primary/50 transition-all group relative backdrop-blur-sm"
    >
      <button
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 z-10 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors bg-white/20 backdrop-blur-sm rounded p-1 border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="w-4 h-4" />
      </button>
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

          {/* Back Side - rotated 180deg initially, so when card flips it shows correctly */}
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
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogTrigger asChild>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowDeleteConfirm(true);
            }}
            className="px-6 py-2 text-muted-foreground hover:text-destructive transition-colors text-sm w-full border-t border-white/10 hover:bg-destructive/10 backdrop-blur-sm bg-white/5"
          >
            Delete Card
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent
          style={{
            background:
              "linear-gradient(135deg, rgba(147, 197, 253, 0.2) 0%, rgba(196, 181, 253, 0.2) 100%)",
            border: "1px solid rgba(255, 255, 255, 0.2)",
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Card</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this flashcard? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowDeleteConfirm(false);
              }}
              className="bg-transparent border border-white/20 text-muted-foreground hover:bg-white/5 hover:text-foreground backdrop-blur-sm"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDelete();
                setShowDeleteConfirm(false);
              }}
              className="bg-transparent border border-destructive/50 text-destructive hover:bg-destructive/10 hover:border-destructive backdrop-blur-sm"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
