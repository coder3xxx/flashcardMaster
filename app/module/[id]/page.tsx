"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";
import Link from "next/link";
import CreateTopicModal from "@/components/create-topic-modal";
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

export default function ModulePage() {
  const [module, setModule] = useState<any>(null);
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const router = useRouter();
  const params = useParams();
  const moduleId = params.id as string;

  useEffect(() => {
    const supabase = getSupabaseClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login");
        return;
      }
      fetchModule();
      fetchTopics();
    });
  }, [moduleId, router]);

  const fetchModule = async () => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("modules")
      .select("*")
      .eq("id", moduleId)
      .single();

    if (!error && data) {
      setModule(data);
    }
  };

  const fetchTopics = async () => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("topics")
      .select("*")
      .eq("module_id", moduleId)
      .order("order_index", { ascending: true });

    if (!error && data) {
      setTopics(data);
    }
    setLoading(false);
  };

  const handleDeleteTopic = async (topicId: string) => {
    const supabase = getSupabaseClient();
    await supabase.from("topics").delete().eq("id", topicId);
    fetchTopics();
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
      const oldIndex = topics.findIndex((topic) => topic.id === active.id);
      const newIndex = topics.findIndex((topic) => topic.id === over.id);

      const newTopics = arrayMove(topics, oldIndex, newIndex);
      setTopics(newTopics);

      // Update order_index in database
      const supabase = getSupabaseClient();
      const updates = newTopics.map((topic, index) => ({
        id: topic.id,
        order_index: index,
      }));

      // Batch update all topics
      for (const update of updates) {
        await supabase
          .from("topics")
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
      <NavHeader showBack backHref="/dashboard" backLabel="Back to Modules" />

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">{module?.title}</h1>
            <p className="text-muted-foreground">{module?.description}</p>
          </div>
          <button
            onClick={() => setShowCreateTopic(true)}
            className="px-6 py-2 bg-accent text-accent-foreground rounded-lg font-semibold hover:bg-accent/90 transition-colors"
          >
            + New Topic
          </button>
        </div>

        {topics.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground mb-4">
              No topics yet. Create your first one!
            </p>
            <button
              onClick={() => setShowCreateTopic(true)}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              Create Topic
            </button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={topics.map((topic) => topic.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {topics.map((topic) => (
                  <SortableTopic
                    key={topic.id}
                    topic={topic}
                    onDelete={() => handleDeleteTopic(topic.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </main>

      <CreateTopicModal
        moduleId={moduleId}
        isOpen={showCreateTopic}
        onClose={() => setShowCreateTopic(false)}
        onCreated={fetchTopics}
      />
    </div>
  );
}

function SortableTopic({
  topic,
  onDelete,
}: {
  topic: any;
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
    id: topic.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? "none" : transition,
    opacity: 1,
    zIndex: isDragging ? 9999 : "auto",
  };

  // Simple hash function to get consistent gradient based on ID
  const hash = topic.id
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const gradientIndex = hash % 6;
  const gradients = [
    "linear-gradient(135deg, rgba(147, 197, 253, 0.2) 0%, rgba(196, 181, 253, 0.2) 100%)",
    "linear-gradient(135deg, rgba(196, 181, 253, 0.2) 0%, rgba(251, 207, 232, 0.2) 100%)",
    "linear-gradient(135deg, rgba(251, 207, 232, 0.2) 0%, rgba(254, 202, 202, 0.2) 100%)",
    "linear-gradient(135deg, rgba(147, 197, 253, 0.2) 0%, rgba(165, 243, 252, 0.2) 100%)",
    "linear-gradient(135deg, rgba(196, 181, 253, 0.2) 0%, rgba(167, 243, 208, 0.2) 100%)",
    "linear-gradient(135deg, rgba(254, 202, 202, 0.2) 0%, rgba(253, 224, 71, 0.2) 100%)",
  ];

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        background: gradients[gradientIndex],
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
      {topic.image_url && (
        <div className="w-full h-32 bg-background/50 relative">
          <img
            src={topic.image_url || "/placeholder.svg"}
            alt={topic.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-6 block hover:bg-white/5 transition-colors">
        <Link href={`/topic/${topic.id}`} className="block">
          <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
            {topic.title}
          </h2>
          <p className="text-sm text-muted-foreground">
            {topic.description || "No description"}
          </p>
        </Link>
      </div>
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogTrigger asChild>
          <button
            onClick={(e) => {
              e.preventDefault();
              setShowDeleteConfirm(true);
            }}
            className="px-6 py-2 text-muted-foreground hover:text-destructive transition-colors text-sm w-full border-t border-white/10 hover:bg-destructive/10 backdrop-blur-sm bg-white/5"
          >
            Delete Topic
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
            <AlertDialogTitle>Delete Topic</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{topic.title}&quot;? This
              action cannot be undone and will delete all cards within this
              topic.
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
