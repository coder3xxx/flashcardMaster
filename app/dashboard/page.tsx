"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSupabaseClient } from "@/lib/supabase/client"
import Link from "next/link"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import NavHeader from "@/components/nav-header"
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
} from "@/components/ui/alert-dialog"

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [modules, setModules] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewModule, setShowNewModule] = useState(false)
  const [newModuleTitle, setNewModuleTitle] = useState("")
  const [newModuleDesc, setNewModuleDesc] = useState("")
  const router = useRouter()

  useEffect(() => {
    const supabase = getSupabaseClient()

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login")
        return
      }
      setUser(session.user)
      fetchModules(session.user.id)
    })
  }, [router])

  const fetchModules = async (userId: string) => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("modules")
      .select("*")
      .eq("user_id", userId)
      .order("order_index", { ascending: true })

    if (!error && data) {
      setModules(data)
    }
    setLoading(false)
  }

  const handleCreateModule = async () => {
    if (!newModuleTitle.trim() || !user) return

    const supabase = getSupabaseClient()

    // Get max order_index for this user
    const { data: existingModules } = await supabase
      .from("modules")
      .select("order_index")
      .eq("user_id", user.id)
      .order("order_index", { ascending: false })
      .limit(1)

    const maxOrderIndex = existingModules && existingModules.length > 0 ? existingModules[0].order_index : -1
    const newOrderIndex = maxOrderIndex + 1

    const { data, error } = await supabase.from("modules").insert([
      {
        user_id: user.id,
        title: newModuleTitle,
        description: newModuleDesc,
        order_index: newOrderIndex,
      },
    ])

    if (!error) {
      setNewModuleTitle("")
      setNewModuleDesc("")
      setShowNewModule(false)
      fetchModules(user.id)
    }
  }

  const handleDeleteModule = async (moduleId: string) => {
    const supabase = getSupabaseClient()
    await supabase.from("modules").delete().eq("id", moduleId)
    fetchModules(user.id)
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id && user) {
      const oldIndex = modules.findIndex((module) => module.id === active.id)
      const newIndex = modules.findIndex((module) => module.id === over.id)

      const newModules = arrayMove(modules, oldIndex, newIndex)
      setModules(newModules)

      // Update order_index in database
      const supabase = getSupabaseClient()
      const updates = newModules.map((module, index) => ({
        id: module.id,
        order_index: index,
      }))

      // Batch update all modules
      for (const update of updates) {
        await supabase.from("modules").update({ order_index: update.order_index }).eq("id", update.id)
      }
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#1a1a2e] to-background">
      <NavHeader />

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold">Your Modules</h1>
          <button
            onClick={() => setShowNewModule(!showNewModule)}
            className="px-6 py-2 bg-accent text-accent-foreground rounded-lg font-semibold hover:bg-accent/90 transition-colors"
          >
            + New Module
          </button>
        </div>

        {/* New Module Form */}
        {showNewModule && (
          <div 
            className="border border-white/20 rounded-xl p-6 mb-8 backdrop-blur-sm"
            style={{
              background: "linear-gradient(135deg, rgba(147, 197, 253, 0.2) 0%, rgba(196, 181, 253, 0.2) 100%)",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
            }}
          >
            <h3 className="text-xl font-semibold mb-4">Create New Module</h3>
            <input
              type="text"
              placeholder="Module title"
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 mb-4 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 backdrop-blur-sm"
            />
            <textarea
              placeholder="Description (optional)"
              value={newModuleDesc}
              onChange={(e) => setNewModuleDesc(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 mb-4 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 resize-none backdrop-blur-sm"
              rows={3}
            />
            <div className="flex gap-3">
              <button
                onClick={handleCreateModule}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                Create Module
              </button>
              <button
                onClick={() => setShowNewModule(false)}
                className="px-6 py-2 border border-white/20 rounded-lg font-semibold hover:bg-white/10 transition-colors backdrop-blur-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Modules Grid */}
        {modules.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground mb-4">No modules yet. Create your first one!</p>
            <button
              onClick={() => setShowNewModule(true)}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              Create Module
            </button>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={modules.map((module) => module.id)} strategy={verticalListSortingStrategy}>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {modules.map((module) => (
                  <SortableModule
                    key={module.id}
                    module={module}
                    onDelete={() => handleDeleteModule(module.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </main>
    </div>
  )
}

function SortableModule({ module, onDelete }: { module: any; onDelete: () => void }) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: module.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? "none" : transition,
    opacity: 1,
    zIndex: isDragging ? 9999 : "auto",
  }

  // Simple hash function to get consistent gradient based on ID
  const hash = module.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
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
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.05)",
      }}
      className="border border-white/20 rounded-xl p-6 hover:border-primary/50 transition-all group relative backdrop-blur-sm"
    >
      <button
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 z-10 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors bg-white/20 backdrop-blur-sm rounded p-1 border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <Link href={`/module/${module.id}`} className="cursor-pointer block pr-8">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
              {module.title}
            </h2>
            <p className="text-sm text-muted-foreground">{module.description || "No description"}</p>
          </div>
          <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
            <AlertDialogTrigger asChild>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setShowDeleteConfirm(true);
                }}
                className="text-muted-foreground hover:text-destructive transition-colors text-sm"
              >
                Delete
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
                <AlertDialogTitle>Delete Module</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete &quot;{module.title}&quot;? This action cannot be undone and will delete all topics and cards within this module.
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
      </Link>
    </div>
  )
}
